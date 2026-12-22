package vn.edu.authshield.secure.signing;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import vn.edu.authshield.secure.*;
import vn.edu.authshield.secure.lms.LmsService;
import java.nio.charset.StandardCharsets;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;

@Service
public class SignatureService {
    private final JdbcTemplate jdbc; private final AccountService accounts;
    private final LmsService lms; private final Pkcs12Signer signer; private final AuditService audit;
    private final Clock clock; private final ObjectMapper mapper=new ObjectMapper();
    public SignatureService(JdbcTemplate jdbc,AccountService accounts,LmsService lms,Pkcs12Signer signer,AuditService audit,Clock clock){
        this.jdbc=jdbc;this.accounts=accounts;this.lms=lms;this.signer=signer;this.audit=audit;this.clock=clock;
    }
    @Transactional
    public Map<String,Object> challenge(String actor,String action,String targetId){
        actor=accounts.requireActiveUsername(actor);accounts.requireNonAdmin(actor);
        if(!Set.of("GRADE_SHEET_LOCK","APPEAL_APPROVE","TIMETABLE_APPROVE").contains(action)||targetId==null||targetId.length()>80)
            throw new ApiException(400,"INVALID_SIGNING_TARGET","Thao tác ký không hợp lệ.");
        if(!Boolean.TRUE.equals(signer.status().get("configured")))throw new ApiException(503,"SIGNING_PROVIDER_UNAVAILABLE","Chưa cấu hình chứng thư ký số hợp lệ.");
        jdbc.queryForMap("SELECT username FROM accounts WHERE username=? FOR UPDATE",actor);
        if(jdbc.queryForObject("SELECT COUNT(*) FROM signature_challenges WHERE username=? AND created_at>=?",Integer.class,actor,Timestamp.from(clock.instant().minusSeconds(60)))>=10)
            throw new ApiException(429,"SIGNING_RATE_LIMIT","Tối đa 10 yêu cầu ký mỗi phút.");
        var snapshot=lms.signingPayload(actor,action,targetId);
        long version=((Number)snapshot.get("version")).longValue();
        String id=UUID.randomUUID().toString(); Instant expires=clock.instant().plusSeconds(120);
        var envelope=new TreeMap<String,Object>();envelope.put("format","AuthShield-LMS-Signature-v1");
        envelope.put("actor",actor);envelope.put("challengeId",id);envelope.put("action",action);envelope.put("targetId",targetId);
        envelope.put("issuedAt",clock.instant().toString());envelope.put("expiresAt",expires.toString());envelope.put("snapshot",snapshot);
        String document=canonical(envelope);String hash=Pkcs12Signer.fingerprint(document.getBytes(StandardCharsets.UTF_8));
        jdbc.update("INSERT INTO signature_challenges(id,username,action,target_id,payload_hash,payload_json,target_version,expires_at) VALUES (?,?,?,?,?,?,?,?)",id,actor,action,targetId,hash,document,version,Timestamp.from(expires));
        audit.record(actor,"SIGNATURE_CHALLENGE_CREATED",action+":"+targetId);
        return Map.of("challengeId",id,"action",action,"targetId",targetId,"payloadHash",hash,"document",document,"expiresAt",expires.toString(),"providerAssurance",signer.status().get("providerAssurance"));
    }
    public void checkConfirmation(String actor,String challengeId){
        actor=accounts.requireActiveUsername(actor);var challenge=owned(actor,challengeId,false);checkUnused(challenge);
    }
    @Transactional
    public Map<String,Object> confirmVerified(String actor,String challengeId){
        actor=accounts.requireActiveUsername(actor);accounts.requireNonAdmin(actor);
        var challenge=owned(actor,challengeId,true);checkUnused(challenge);
        String action=(String)challenge.get("action"),target=(String)challenge.get("target_id");
        var fresh=lms.signingPayloadForUpdate(actor,action,target);
        String document=(String)challenge.get("payload_json");
        try {
            var stored=mapper.readTree(document).get("snapshot");
            Object saved=mapper.treeToValue(stored,Object.class);
            if(!canonical(saved).equals(canonical(fresh)))throw new ApiException(409,"SIGNING_TARGET_CHANGED","Dữ liệu đã thay đổi. Tạo yêu cầu ký mới.");
        }catch(ApiException exception){throw exception;}catch(Exception exception){throw new IllegalStateException("Stored signing document invalid",exception);}
        if(!Pkcs12Signer.fingerprint(document.getBytes(StandardCharsets.UTF_8)).equals(challenge.get("payload_hash")))
            throw new ApiException(409,"SIGNING_DOCUMENT_INVALID","Tài liệu yêu cầu ký không còn toàn vẹn.");
        var signed=signer.sign(document.getBytes(StandardCharsets.UTF_8));
        String id=UUID.randomUUID().toString();
        jdbc.update("INSERT INTO signature_records(id,challenge_id,username,action,target_id,payload_json,payload_hash,signature_base64,certificate_base64,certificate_fingerprint,algorithm,provider_assurance,signed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            id,challengeId,actor,action,target,document,challenge.get("payload_hash"),signed.signatureBase64(),signed.certificateBase64(),signed.fingerprint(),signed.algorithm(),signed.providerAssurance(),Timestamp.from(clock.instant()));
        lms.completeSignedAction(actor,action,target,((Number)challenge.get("target_version")).longValue(),id);
        if(jdbc.update("UPDATE signature_challenges SET consumed=TRUE WHERE id=? AND consumed=FALSE",challengeId)!=1)
            throw new ApiException(409,"SIGNING_CHALLENGE_CONSUMED","Yêu cầu ký đã được sử dụng.");
        audit.record(actor,"DIGITAL_SIGNATURE_CREATED",action+":"+target);
        return Map.of("signatureId",id,"algorithm",signed.algorithm(),"certificateFingerprint",signed.fingerprint(),"providerAssurance",signed.providerAssurance(),"verificationValid",true,"legalValidityAsserted",false);
    }
    public Map<String,Object> record(String actor,String id){
        actor=accounts.requireActiveUsername(actor);accounts.requireNonAdmin(actor);
        var rows=jdbc.queryForList("SELECT * FROM signature_records WHERE id=?",id);
        if(rows.isEmpty())throw new ApiException(404,"SIGNATURE_NOT_FOUND","Không tìm thấy chữ ký.");
        var record=rows.getFirst();lms.authorizeSignatureRead(actor,(String)record.get("action"),(String)record.get("target_id"));
        return record;
    }
    public Map<String,Object> verify(String actor,String id){
        var record=record(actor,id);String payload=(String)record.get("payload_json");
        boolean documentHash=Pkcs12Signer.fingerprint(payload.getBytes(StandardCharsets.UTF_8)).equals(record.get("payload_hash"));
        boolean valid=documentHash&&signer.verify(payload.getBytes(StandardCharsets.UTF_8),(String)record.get("signature_base64"),(String)record.get("certificate_base64"),(String)record.get("certificate_fingerprint"));
        return Map.of("signatureId",id,"verificationValid",valid,"documentHashValid",documentHash,"certificateFingerprint",record.get("certificate_fingerprint"),"providerAssurance",record.get("provider_assurance"),"legalValidityAsserted",false,"qualifiedTimestamp",false);
    }
    private Map<String,Object> owned(String actor,String id,boolean lock){
        var rows=jdbc.queryForList("SELECT * FROM signature_challenges WHERE id=? AND username=?"+(lock?" FOR UPDATE":""),id,actor);
        if(rows.isEmpty())throw new ApiException(404,"SIGNING_CHALLENGE_NOT_FOUND","Không tìm thấy yêu cầu ký của tài khoản.");return rows.getFirst();
    }
    private void checkUnused(Map<String,Object> value){
        if(Boolean.TRUE.equals(value.get("consumed")))throw new ApiException(409,"SIGNING_CHALLENGE_CONSUMED","Yêu cầu ký đã được sử dụng.");
        if(!((Timestamp)value.get("expires_at")).toInstant().isAfter(clock.instant()))throw new ApiException(410,"SIGNING_CHALLENGE_EXPIRED","Yêu cầu ký đã hết hạn.");
    }
    public String canonical(Object value){try{return mapper.writeValueAsString(normalize(value));}catch(Exception exception){throw new IllegalStateException("Signing document encoding failed",exception);}}
    private Object normalize(Object value){
        if(value instanceof Map<?,?> map){var sorted=new TreeMap<String,Object>();map.forEach((key,item)->sorted.put(String.valueOf(key),normalize(item)));return sorted;}
        if(value instanceof Iterable<?> values){var list=new ArrayList<Object>();values.forEach(item->list.add(normalize(item)));return list;}
        if(value instanceof BigDecimal decimal)return decimal.stripTrailingZeros().toPlainString();
        if(value instanceof Timestamp timestamp)return timestamp.toInstant().toString();
        if(value instanceof java.sql.Date date)return date.toLocalDate().toString();
        if(value instanceof java.time.temporal.TemporalAccessor)return value.toString();
        return value;
    }
}

package vn.edu.authshield.secure;
import com.eatthepath.otp.TimeBasedOneTimePasswordGenerator;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
@Service
public class TotpService {
 private final SecretKeySpec encryptionKey;
 private final TimeBasedOneTimePasswordGenerator generator;
 private final Clock clock;
 public TotpService(@Value("${authshield.totp-key}") String key,Clock clock) throws Exception {
  byte[] decoded;
  try { decoded=Base64.getDecoder().decode(key); } catch(IllegalArgumentException e){throw new IllegalStateException("AUTHSHIELD_TOTP_KEY must be Base64 32 bytes");}
  if(decoded.length!=32)throw new IllegalStateException("AUTHSHIELD_TOTP_KEY must be Base64 32 bytes; preserve the same key across restarts");
  this.encryptionKey=new SecretKeySpec(decoded,"AES");this.clock=clock;
  this.generator=new TimeBasedOneTimePasswordGenerator(Duration.ofSeconds(60),6,"HmacSHA1");
 }
 public long step(){return clock.instant().getEpochSecond()/60;}
 public Instant now(){return clock.instant();}
 public String newEncryptedSecret(){
  try{KeyGenerator keyGenerator=KeyGenerator.getInstance("HmacSHA1");keyGenerator.init(160);return encrypt(keyGenerator.generateKey().getEncoded());}
  catch(Exception e){throw new IllegalStateException("Could not create MFA credential",e);}
 }
 private String encrypt(byte[] plaintext)throws Exception{
  byte[] nonce=new byte[12];new SecureRandom().nextBytes(nonce);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
  cipher.init(Cipher.ENCRYPT_MODE,encryptionKey,new GCMParameterSpec(128,nonce));
  byte[] encrypted=cipher.doFinal(plaintext);byte[] packed=new byte[nonce.length+encrypted.length];
  System.arraycopy(nonce,0,packed,0,nonce.length);System.arraycopy(encrypted,0,packed,nonce.length,encrypted.length);
  return Base64.getEncoder().encodeToString(packed);
 }
 public String code(String encryptedSecret){return codeAt(encryptedSecret,clock.instant());}
 public String codeAt(String encryptedSecret,Instant instant){
  try{byte[] packed=Base64.getDecoder().decode(encryptedSecret);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
   cipher.init(Cipher.DECRYPT_MODE,encryptionKey,new GCMParameterSpec(128,Arrays.copyOfRange(packed,0,12)));
   var secret=new SecretKeySpec(cipher.doFinal(Arrays.copyOfRange(packed,12,packed.length)),"HmacSHA1");
   return String.format(Locale.ROOT,"%06d",generator.generateOneTimePassword(secret,instant));
  }catch(Exception e){throw new IllegalStateException("Could not read MFA credential; verify encryption key",e);}
 }
}

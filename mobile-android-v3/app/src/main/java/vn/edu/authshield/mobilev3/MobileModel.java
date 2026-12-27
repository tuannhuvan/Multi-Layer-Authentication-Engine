package vn.edu.authshield.mobilev3;

import org.json.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

/** Typed form/visibility model; these UI rules never replace server authorization. */
public final class MobileModel {
 private final JSONObject data,resources;
 public MobileModel(String metadata)throws JSONException{data=new JSONObject(metadata);resources=data.getJSONObject("resources");}
 public JSONObject spec(String name){JSONObject value=resources.optJSONObject(name);if(value==null)throw new IllegalArgumentException("Không có chức năng học vụ này.");return value;}
 public String title(String resource){return spec(resource).optString("title",resource);}
 public String label(String name){return data.optJSONObject("labels").optString(name,name);}
 public String status(String value){return data.optJSONObject("statusLabels").optString(value,value);}
 public boolean has(JSONObject session,JSONArray roles){JSONArray actual=session.optJSONArray("roles");if(actual==null||roles==null)return false;for(int i=0;i<roles.length();i++)for(int j=0;j<actual.length();j++)if(roles.optString(i).equals(actual.optString(j)))return true;return false;}
 public List<String> visible(JSONObject session){List<String> result=new ArrayList<>();Iterator<String> names=resources.keys();while(names.hasNext()){String name=names.next();if(has(session,spec(name).optJSONArray("read")))result.add(name);}Collections.sort(result,Comparator.comparing(this::title));return result;}
 public String endpoint(String resource){JSONObject spec=spec(resource);return spec.optBoolean("account")?"/api/v3/admin/accounts":"/api/v3/lms/"+(spec.optBoolean("admin")?"admin/":"")+resource;}
 public JSONArray fields(String resource,boolean edit)throws JSONException{JSONObject spec=spec(resource);return edit&&spec.has("editFields")?spec.getJSONArray("editFields"):spec.getJSONArray("fields");}
 public boolean canCreate(String resource,JSONObject session){return has(session,spec(resource).optJSONArray("create"));}
 public boolean canEdit(String resource,JSONObject row,JSONObject session){
  if(!has(session,spec(resource).optJSONArray("edit")))return false;
  String state=row.optString("sheet_status",row.optString("status"));String actor=session.optString("username");
  if(resource.equals("users"))return !row.optBoolean("is_admin")&&!row.optBoolean("admin")&&!actor.equals(row.optString("username"));
  if(resource.equals("grades"))return state.equals("DRAFT")||(state.equals("UNLOCKED")&&actor.equals(row.optString("unlock_maker_username"))&&row.optString("student_code").equals(row.optString("unlocked_student_code"))&&future(row.optString("unlock_until")));
  if(resource.equals("timetable"))return state.equals("DRAFT");
  if(resource.equals("messages"))return actor.equals(row.optString("recipient_username"))&&row.isNull("read_at");
  if(resource.equals("notices"))return has(session,new JSONArray().put("ROLE_BOARD"))||actor.equals(row.optString("created_by"));
  if(Arrays.asList("leaves","exemptions","appeals","payment-intents").contains(resource))return Arrays.asList("PENDING","PENDING_APPROVAL","SUBMITTED").contains(state)&&!actor.equals(row.optString("maker_username"));
  if(resource.equals("invoices"))return state.equals("ISSUED");
  return true;
 }
 public boolean canSign(String resource,JSONObject row,JSONObject session){
  if(!spec(resource).has("sign")||session.optBoolean("is_admin"))return false;
  String state=row.optString("status"),actor=session.optString("username");
  if(resource.equals("grade-sheets"))return has(session,new JSONArray().put("ROLE_TEACHER"))&&(state.equals("DRAFT")||(state.equals("UNLOCKED")&&actor.equals(row.optString("unlock_maker_username"))&&future(row.optString("unlock_until"))));
  if(resource.equals("appeals"))return has(session,new JSONArray().put("ROLE_BOARD"))&&!actor.equals(row.optString("maker_username"))&&state.equals("PENDING");
  return has(session,new JSONArray().put("ROLE_BOARD"))&&state.equals("DRAFT");
 }
 private boolean future(String value){try{return Instant.parse(value).isAfter(Instant.now());}catch(Exception ignored){return false;}}
 public JSONObject serialize(String resource,Map<String,Object> values,boolean editing,JSONObject row)throws JSONException{
  JSONObject result=new JSONObject();JSONArray fields=fields(resource,editing);
  for(int i=0;i<fields.length();i++){
   JSONObject field=fields.getJSONObject(i);String name=field.getString("name"),type=field.optString("type","text"),label=field.getString("label");Object raw=values.get(name);
   if(type.equals("boolean")){result.put(name,Boolean.TRUE.equals(raw));continue;}
   if(type.equals("roles")||type.equals("csv")){
    JSONArray array=raw instanceof JSONArray?(JSONArray)raw:new JSONArray();
    if(type.equals("roles")){if(array.length()==0)throw new IllegalArgumentException("Chọn vai trò học đường.");for(int j=0;j<array.length();j++)if(!Arrays.asList("ROLE_TEACHER","ROLE_BOARD","ROLE_STUDENT","ROLE_PARENT").contains(array.getString(j)))throw new IllegalArgumentException("Không gán quyền admin qua biểu mẫu học đường.");}
    result.put(name,array);continue;
   }
   String value=raw==null?"":raw.toString();if(!type.equals("password"))value=value.trim();
   if(type.equals("reference")&&raw!=null&&!(raw instanceof String))throw new IllegalArgumentException(label+" phải là mã chuỗi từ danh sách lựa chọn.");
   if(value.isEmpty()){if(field.optBoolean("required",true))throw new IllegalArgumentException("Cần nhập "+label.toLowerCase(Locale.ROOT)+".");continue;}
   if(type.equals("number")||type.equals("integer")){
    try{BigDecimal number=new BigDecimal(value);if(type.equals("integer")&&number.stripTrailingZeros().scale()>0||field.has("min")&&number.compareTo(new BigDecimal(field.get("min").toString()))<0||field.has("max")&&number.compareTo(new BigDecimal(field.get("max").toString()))>0||type.equals("number")&&number.scale()>2)throw new NumberFormatException();result.put(name,type.equals("integer")?number.intValueExact():number);}catch(Exception e){throw new IllegalArgumentException(label+" không hợp lệ.");}
   }else if(type.equals("datetime-local")){try{result.put(name,Instant.parse(value).toString());}catch(Exception e){throw new IllegalArgumentException(label+" phải có thời điểm UTC hợp lệ.");}}
   else if(type.equals("date")){try{java.time.LocalDate.parse(value);result.put(name,value);}catch(Exception e){throw new IllegalArgumentException(label+" phải có dạng YYYY-MM-DD.");}}
   else {if(type.equals("url")&&!value.startsWith("https://"))throw new IllegalArgumentException("Học liệu chỉ dùng liên kết HTTPS.");result.put(name,value);}
  }
  if(editing){Object version=row.opt("version");if(!(version instanceof Number)||((Number)version).longValue()<0||((Number)version).doubleValue()!=((Number)version).longValue())throw new IllegalArgumentException("Thiếu phiên bản. Tải lại dữ liệu trước khi sửa.");result.put("version",version);}
  if(spec(resource).optBoolean("account")){
   JSONArray roles=result.getJSONArray("roles"),classes=result.getJSONArray("assignedClasses"),students=result.getJSONArray("studentCodes");Set<String> selected=new HashSet<>();for(int i=0;i<roles.length();i++)selected.add(roles.getString(i));
   if(selected.size()!=roles.length()||selected.size()>2||selected.size()==2&&!(selected.contains("ROLE_BOARD")&&selected.contains("ROLE_TEACHER")))throw new IllegalArgumentException("Chỉ kết hợp vai trò ban giám hiệu và giáo viên.");
   if(!selected.contains("ROLE_TEACHER")&&classes.length()>0||!selected.contains("ROLE_STUDENT")&&!selected.contains("ROLE_PARENT")&&students.length()>0||selected.contains("ROLE_STUDENT")&&students.length()!=1||selected.contains("ROLE_PARENT")&&students.length()==0)throw new IllegalArgumentException("Chọn đúng lớp phụ trách hoặc học sinh liên kết cho vai trò.");
   if(!editing){String password=result.optString("password");if(password.length()<12||password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)throw new IllegalArgumentException("Mật khẩu cố định cần ít nhất 12 ký tự và tối đa 72 byte UTF-8.");result.put("admin",false);}
  }
  return result;
 }
 public String choiceId(String source,JSONObject row){return Arrays.asList("users","teachers").contains(source)?row.optString("username"):source.equals("students")?row.optString("student_code",row.optString("id")):row.optString("id");}
 public String choiceLabel(String source,JSONObject row){String id=choiceId(source,row);String name=row.optString("full_name",row.optString("name",row.optString("title",id)));return name.equals(id)?name:name+" · "+id;}
}

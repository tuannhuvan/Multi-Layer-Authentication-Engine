package vn.edu.authshield.mobilev3;

import android.app.*;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.net.URLEncoder;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.*;

/** Native typed forms; UI visibility is never a replacement for server authorization. */
public class LmsActivity extends Activity {
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private SecureApi api;private MobileModel model;private LinearLayout panel;private TextView status;
 private EditText username,password,totp;private JSONObject session;private boolean admin,busy;
 private interface Work{JSONObject run()throws Exception;}
 private interface Show{void accept(JSONObject result)throws Exception;}
 private interface Value{Object read();default void clearSecret(){}}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE,WindowManager.LayoutParams.FLAG_SECURE);api=new SecureApi(BuildConfig.API_BASE_URL);
  try(java.io.InputStream stream=getAssets().open("lms-forms.json")){
   java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[4096];int count;while((count=stream.read(buffer))!=-1)bytes.write(buffer,0,count);
   model=new MobileModel(bytes.toString("UTF-8"));loginView();
  }catch(Exception error){base("Không khởi tạo được ứng dụng");status.setText("Thiếu cấu hình biểu mẫu. Kiểm tra bản build staging.");}
 }
 private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
 private void base(String title){ScrollView scroll=new ScrollView(this);panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(18),dp(18),dp(18),dp(24));scroll.addView(panel);setContentView(scroll);text(title,23);status=text("Bản thử riêng · dữ liệu và quyền được kiểm tra tại server",14);}
 private TextView text(String value,int size){TextView view=new TextView(this);view.setText(value);view.setTextSize(size);view.setTextColor(0xff16334b);view.setPadding(0,dp(7),0,dp(7));panel.addView(view);return view;}
 private EditText input(String label,int type){EditText field=new EditText(this);field.setHint(label);field.setContentDescription(label);field.setInputType(type);panel.addView(field);return field;}
 private void button(String title,Runnable action){Button view=new Button(this);view.setText(title);view.setOnClickListener(v->{if(!busy)action.run();});panel.addView(view);}
 private void back(){button("Về tổng quan",()->{try{workspace();}catch(Exception e){status.setText("Không mở được trang tổng quan.");}});}
 private static String encoded(String value){try{return URLEncoder.encode(value,"UTF-8").replace("+","%20");}catch(Exception e){throw new IllegalArgumentException("Mã bản ghi không hợp lệ.");}}
 private void request(Work work,Show show){
  if(busy)return;busy=true;status.setText("Đang kết nối…");worker.execute(()->{
   try{JSONObject result=work.run();runOnUiThread(()->{busy=false;if(isDestroyed())return;try{status.setText("");show.accept(result);}catch(Exception failure){status.setText("Phản hồi server không hợp lệ.");}});}
   catch(Exception error){runOnUiThread(()->{busy=false;if(isDestroyed())return;if(error instanceof SecureApi.Failure&&((SecureApi.Failure)error).status==401&&session!=null){api.clearPortal(admin);session=null;loginView();}status.setText(error.getMessage()==null?"Thao tác chưa hoàn tất. Thử tải lại.":error.getMessage());});}
  });
 }
 private String roleLabel(String role){switch(role){case "ROLE_ADMIN":return "Quản trị hệ thống";case "ROLE_BOARD":return "Ban giám hiệu";case "ROLE_TEACHER":return "Giáo viên";case "ROLE_STUDENT":return "Học sinh";case "ROLE_PARENT":return "Phụ huynh";default:return role;}}
 private void loginView(){
  base("AuthShield LMS V3");Switch portal=new Switch(this);portal.setText("Cổng admin riêng");portal.setChecked(admin);panel.addView(portal);
  username=input("Tên đăng nhập",InputType.TYPE_CLASS_TEXT);password=input("Mật khẩu",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);totp=input("TOTP 60 giây do admin cấp",InputType.TYPE_CLASS_NUMBER);totp.setVisibility(admin?View.GONE:View.VISIBLE);
  portal.setOnCheckedChangeListener((v,value)->{if(busy){portal.setChecked(admin);return;}admin=value;password.setText("");totp.setText("");totp.setVisibility(value?View.GONE:View.VISIBLE);});
  button("Đăng nhập",()->{final String actor=username.getText().toString().trim(),secret=password.getText().toString(),code=totp.getText().toString().trim();final boolean administrator=admin;password.setText("");totp.setText("");request(()->{JSONObject body=new JSONObject().put("username",actor).put("password",secret);if(!administrator)body.put("totp",code);return api.send("POST",administrator?"/api/v2/admin/login":"/api/v2/auth/login",body);},result->{session=result;workspace();});});
 }
 private void logout(){if(busy)return;busy=true;worker.execute(()->{String warning=null;try{api.send("POST",admin?"/api/v2/admin/logout":"/api/v2/auth/logout",new JSONObject());}catch(Exception e){warning="Đã xóa phiên thiết bị; chưa xác nhận thu hồi phiên server.";}finally{api.clearPortal(admin);}final String message=warning;runOnUiThread(()->{busy=false;session=null;if(isDestroyed())return;loginView();if(message!=null)status.setText(message);});});}
 private void workspace()throws Exception{
  base("LMS · "+session.optString("full_name",session.optString("username")));text(rolesText(session.getJSONArray("roles")),15);button("Đăng xuất",this::logout);
  for(String resource:model.visible(session))button(model.title(resource),()->openResource(resource));
  if(admin){button("Cấp TOTP cho người dùng",this::totpAccounts);button("Nhật ký hệ thống",()->request(()->api.send("GET","/api/v2/admin/audit",null),this::auditView));button("Trạng thái chứng thư ký",()->request(()->api.send("GET","/api/v3/admin/signing/status",null),result->{base("Chứng thư ký trên server");text(result.optBoolean("configured")?"Đã cấu hình chứng thư":"Chưa cấu hình chứng thư; thao tác ký sẽ bị từ chối.",17);text("Chứng thư nội bộ không chứng minh danh tính ký đủ điều kiện pháp lý hoặc HSM.",15);back();}));}
  else button("Trợ lý Qwen3",this::aiView);
 }
 private void aiView(){base("Hỏi Qwen3");EditText question=input("Câu hỏi học tập; không nhập mật khẩu hoặc TOTP",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);question.setMinLines(3);button("Gửi câu hỏi",()->{String prompt=question.getText().toString();request(()->api.send("POST","/api/v2/ai/chat",new JSONObject().put("message",prompt)),result->text(result.getString("reply"),17));});back();}
 private void openResource(String resource){request(()->api.send("GET",model.endpoint(resource),null),result->renderResource(resource,result));}
 private void renderResource(String resource,JSONObject result)throws Exception{
  base(model.title(resource));back();JSONObject spec=model.spec(resource);if(spec.has("note"))text(spec.getString("note"),14);button("Tải lại",()->openResource(resource));
  if(model.canCreate(resource,session))button("Thêm "+model.title(resource).toLowerCase(Locale.ROOT),()->openForm(resource,null));
  JSONArray rows=result.optJSONArray(spec.optBoolean("account")?"accounts":"items");if(rows==null)throw new IllegalArgumentException();text(rows.length()+" bản ghi trong phạm vi được cấp",14);
  for(int i=0;i<rows.length();i++){
   JSONObject row=rows.getJSONObject(i);JSONArray columns=spec.getJSONArray("columns");StringBuilder summary=new StringBuilder();
   for(int j=0;j<columns.length();j++){String key=columns.getString(j);Object value=row.opt(key);if(value==null||value==JSONObject.NULL)continue;String shown=key.equals("roles")?rolesText(row.optJSONArray(key)):key.equals("status")||key.equals("sheet_status")?model.status(value.toString()):value.toString();summary.append(model.label(key)).append(": ").append(shown).append('\n');}text(summary.toString(),16);
   if(model.canEdit(resource,row,session))button(resource.equals("submissions")?"Chấm bài":Arrays.asList("leaves","exemptions","payment-intents").contains(resource)?"Xử lý yêu cầu":"Chỉnh sửa",()->openForm(resource,row));
   if(model.canSign(resource,row,session))button(resource.equals("appeals")?"Duyệt mở khóa bằng chữ ký":"Xem tài liệu và ký xác nhận",()->challenge(resource,row));
   if(!row.isNull("signature_id")&&!row.optString("signature_id").isEmpty())button("Xác minh chữ ký",()->verifySignature(row.optString("signature_id")));
  }
 }
 private String rolesText(JSONArray roles){if(roles==null)return "";List<String> labels=new ArrayList<>();for(int i=0;i<roles.length();i++)labels.add(roleLabel(roles.optString(i)));return String.join(", ",labels);}
 private void openForm(String resource,JSONObject row){request(()->{
  JSONObject catalog=api.send("GET",admin?"/api/v3/lms/admin/catalog":"/api/v3/lms/catalog",null);JSONArray fields=model.fields(resource,row!=null);Set<String> sources=new HashSet<>();for(int i=0;i<fields.length();i++)if(fields.getJSONObject(i).has("source"))sources.add(fields.getJSONObject(i).getString("source"));
  if(sources.contains("gradeSheets"))catalog.put("gradeSheets",api.send("GET","/api/v3/lms/grade-sheets",null).getJSONArray("items"));for(String source:new String[]{"assignments","invoices"})if(sources.contains(source))catalog.put(source,api.send("GET","/api/v3/lms/"+source,null).getJSONArray("items"));return catalog;
 },catalog->renderForm(resource,row,catalog));}
 private void renderForm(String resource,JSONObject row,JSONObject catalog)throws Exception{
  boolean editing=row!=null;base((editing?"Chỉnh sửa · ":"Thêm · ")+model.title(resource));LinkedHashMap<String,Value> bindings=new LinkedHashMap<>();JSONArray fields=model.fields(resource,editing);for(int i=0;i<fields.length();i++){JSONObject item=fields.getJSONObject(i);bindings.put(item.getString("name"),field(item,row,catalog));}
  button("Lưu trên server",()->{try{Map<String,Object> values=new HashMap<>();for(Map.Entry<String,Value> binding:bindings.entrySet())values.put(binding.getKey(),binding.getValue().read());JSONObject body=model.serialize(resource,values,editing,row);for(Value binding:bindings.values())binding.clearSecret();String target=model.endpoint(resource)+(editing?"/"+encoded(row.optString(model.spec(resource).optBoolean("account")?"username":"id")):"");request(()->api.send(editing?(model.spec(resource).optBoolean("account")?"PATCH":"PUT"):"POST",target,body),result->openResource(resource));}catch(Exception error){status.setText(error.getMessage());}});button("Hủy",()->openResource(resource));
 }
 private Value field(JSONObject field,JSONObject row,JSONObject catalog)throws Exception{
  String name=field.getString("name"),label=field.getString("label"),type=field.optString("type","text");Object previous=row==null?null:row.opt(name);if(previous==JSONObject.NULL)previous=null;text(label+(field.optBoolean("required",true)?" *":""),15);
  if(type.equals("boolean")){CheckBox box=new CheckBox(this);box.setText(label);box.setChecked(Boolean.TRUE.equals(previous));panel.addView(box);return box::isChecked;}
  if(type.equals("roles")||type.equals("csv"))return multiSelection(type,name,label,previous,catalog);
  if(type.equals("reference")||type.equals("select")){
   Spinner spinner=new Spinner(this);List<String> ids=new ArrayList<>(),labels=new ArrayList<>();ids.add("");labels.add("Chọn "+label.toLowerCase(Locale.ROOT));
   if(type.equals("reference")){String source=field.getString("source");JSONArray rows=catalog.optJSONArray(source);if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject choice=rows.getJSONObject(i);ids.add(model.choiceId(source,choice));labels.add(model.choiceLabel(source,choice));}}
   else{JSONArray choices=field.getJSONArray("values");for(int i=0;i<choices.length();i++){String value=choices.getString(i);ids.add(value);labels.add(model.status(value));}}
   spinner.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,labels));int selected=ids.indexOf(previous==null?"":previous.toString());if(selected>=0)spinner.setSelection(selected);panel.addView(spinner);return ()->ids.get(spinner.getSelectedItemPosition());
  }
  if(type.equals("date")||type.equals("datetime-local"))return dateSelection(label,type,previous);
  int inputType=type.equals("password")?InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD:type.equals("integer")?InputType.TYPE_CLASS_NUMBER:type.equals("number")?InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL:type.equals("textarea")?InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE:InputType.TYPE_CLASS_TEXT;EditText input=input(label,inputType);if(type.equals("textarea"))input.setMinLines(3);if(previous!=null)input.setText(previous.toString());return new Value(){public Object read(){return input.getText().toString();}public void clearSecret(){if(type.equals("password"))input.setText("");}};
 }
 private Value multiSelection(String type,String name,String label,Object previous,JSONObject catalog)throws Exception{
  List<String> ids=new ArrayList<>(),labels=new ArrayList<>();Set<String> selected=new LinkedHashSet<>();if(previous instanceof JSONArray)for(int i=0;i<((JSONArray)previous).length();i++)selected.add(((JSONArray)previous).getString(i));
  if(type.equals("roles")){for(String role:new String[]{"ROLE_BOARD","ROLE_TEACHER","ROLE_STUDENT","ROLE_PARENT"}){ids.add(role);labels.add(roleLabel(role));}}
  else{String source=name.equals("assignedClasses")?"classes":"students";JSONArray choices=catalog.optJSONArray(source);if(choices!=null)for(int i=0;i<choices.length();i++){JSONObject item=choices.getJSONObject(i);ids.add(model.choiceId(source,item));labels.add(model.choiceLabel(source,item));}}
  Button choose=new Button(this);choose.setText(label+" · đã chọn "+selected.size());choose.setOnClickListener(v->{boolean[] checked=new boolean[ids.size()];for(int i=0;i<ids.size();i++)checked[i]=selected.contains(ids.get(i));new AlertDialog.Builder(this).setTitle(label).setMultiChoiceItems(labels.toArray(new String[0]),checked,(dialog,which,on)->{if(on)selected.add(ids.get(which));else selected.remove(ids.get(which));}).setPositiveButton("Xong",(dialog,which)->choose.setText(label+" · đã chọn "+selected.size())).show();});panel.addView(choose);return ()->new JSONArray(selected);
 }
 private Value dateSelection(String label,String type,Object previous){
  String[] value={previous==null?"":previous.toString()};Button choose=new Button(this);choose.setText(value[0].isEmpty()?"Chọn "+label.toLowerCase(Locale.ROOT):friendlyDate(value[0]));choose.setOnClickListener(view->{LocalDate initial=LocalDate.now();try{initial=type.equals("date")?LocalDate.parse(value[0]):Instant.parse(value[0]).atZone(ZoneId.systemDefault()).toLocalDate();}catch(Exception ignored){}LocalDate selected=initial;new DatePickerDialog(this,(picker,year,month,day)->{LocalDate date=LocalDate.of(year,month+1,day);if(type.equals("date")){value[0]=date.toString();choose.setText(friendlyDate(value[0]));}else new TimePickerDialog(this,(clock,hour,minute)->{value[0]=date.atTime(hour,minute).atZone(ZoneId.systemDefault()).toInstant().toString();choose.setText(friendlyDate(value[0]));},12,0,true).show();},selected.getYear(),selected.getMonthValue()-1,selected.getDayOfMonth()).show();});panel.addView(choose);return ()->value[0];
 }
 private String friendlyDate(String value){try{return Instant.parse(value).atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));}catch(Exception e){try{return LocalDate.parse(value).format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));}catch(Exception ignored){return value;}}}
 private void challenge(String resource,JSONObject row){request(()->api.send("POST","/api/v3/signatures/challenges",new JSONObject().put("action",model.spec(resource).getString("sign")).put("targetId",row.getString("id"))),value->reviewChallenge(resource,value));}
 private void reviewChallenge(String resource,JSONObject challenge)throws Exception{
  base("Kiểm tra tài liệu trước khi ký");text("Chữ ký do chứng thư server thực hiện, gắn tài khoản và nội dung. Không khẳng định mỗi giáo viên có chứng thư riêng đủ điều kiện pháp lý hoặc HSM.",15);text("Hết hạn yêu cầu: "+friendlyDate(challenge.getString("expiresAt")),15);TextView document=text(challenge.getString("document"),13);document.setTypeface(android.graphics.Typeface.MONOSPACE);document.setTextIsSelectable(true);CheckBox review=new CheckBox(this);review.setText("Tôi đã đọc đúng tài liệu và đồng ý thao tác này");panel.addView(review);text("Mã đã dùng đăng nhập không dùng lại; lấy mã ở chu kỳ kế tiếp.",16);EditText secret=input("Nhập lại mật khẩu",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);EditText code=input("TOTP mới do admin cấp",InputType.TYPE_CLASS_NUMBER);
  button("Xác nhận ký nội dung đã xem",()->{if(!review.isChecked()){status.setText("Cần đọc và xác nhận tài liệu trước khi ký.");return;}final String password=secret.getText().toString(),otp=code.getText().toString();secret.setText("");code.setText("");request(()->{if(!Instant.parse(challenge.getString("expiresAt")).isAfter(Instant.now()))throw new IllegalArgumentException("Yêu cầu ký đã hết hạn. Tạo yêu cầu mới.");JSONObject signed=api.send("POST","/api/v3/signatures/confirm",new JSONObject().put("challengeId",challenge.getString("challengeId")).put("password",password).put("totp",otp));return api.send("GET","/api/v3/signatures/"+encoded(signed.getString("signatureId"))+"/verify",null);},result->{signatureResult(result);button("Về danh sách",()->openResource(resource));});});button("Hủy ký",()->openResource(resource));
 }
 private void verifySignature(String id){request(()->api.send("GET","/api/v3/signatures/"+encoded(id)+"/verify",null),this::signatureResult);}
 private void signatureResult(JSONObject value){base("Xác minh chữ ký");text(value.optBoolean("verificationValid")?"Server xác minh chữ ký hợp lệ cho tài liệu đã lưu.":"Không xác minh được chữ ký hoặc tài liệu đã thay đổi.",18);text("Đây không phải xác nhận giá trị pháp lý hoặc dấu thời gian đủ điều kiện.",15);text("Dấu vân tay chứng thư: "+value.optString("certificateFingerprint"),13);back();}
 private void totpAccounts(){request(()->api.send("GET","/api/v2/admin/accounts",null),result->{base("Cấp TOTP 60 giây");text("Chỉ cấp cho đúng người dùng đã xác minh. Mỗi lần cấp được ghi nhật ký.",15);JSONArray accounts=result.getJSONArray("accounts");for(int i=0;i<accounts.length();i++){JSONObject account=accounts.getJSONObject(i);text(account.optString("full_name")+" · "+account.getString("username"),16);if(account.optBoolean("enabled"))button("Cấp mã",()->request(()->api.send("POST","/api/v2/admin/totp/"+encoded(account.getString("username")),new JSONObject()),this::showCode));}back();});}
 private void showCode(JSONObject code)throws Exception{long deadline=Instant.parse(code.getString("validUntil")).toEpochMilli();String secret=code.getString("code");AlertDialog dialog=new AlertDialog.Builder(this).setTitle("TOTP do admin cấp").setMessage("Đang chuẩn bị mã…").setPositiveButton("Đóng",null).create();Handler timer=new Handler(Looper.getMainLooper());Runnable update=new Runnable(){public void run(){if(isDestroyed()||!dialog.isShowing())return;long remaining=Math.max(0,(deadline-System.currentTimeMillis()+999)/1000);dialog.setMessage(remaining>0?secret+"\nCòn "+remaining+" giây":"Mã đã hết hạn. Yêu cầu cấp mã mới.");if(remaining>0)timer.postDelayed(this,1000);}};dialog.setOnDismissListener(d->timer.removeCallbacks(update));dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);dialog.show();update.run();}
 private void auditView(JSONObject result)throws Exception{base("Nhật ký hệ thống");JSONArray events=result.getJSONArray("events");for(int i=0;i<events.length();i++){JSONObject event=events.getJSONObject(i);text(event.optString("occurred_at")+" · "+event.optString("actor")+"\n"+event.optString("action")+" · "+event.optString("target"),14);}back();}
 @Override public void onDestroy(){if(api!=null)api.close();worker.shutdown();super.onDestroy();}
}

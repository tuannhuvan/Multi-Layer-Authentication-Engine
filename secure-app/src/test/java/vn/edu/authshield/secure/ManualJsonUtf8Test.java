package vn.edu.authshield.secure;
import java.nio.ByteBuffer;
import java.nio.charset.*;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;
class ManualJsonUtf8Test {
 @Test void securityAndRateErrorsOverrideServletIso88591BeforeWriting()throws Exception{
  var mapper=JsonMapper.builder().build();
  for(boolean rate:new boolean[]{false,true}){
   var response=new MockHttpServletResponse();response.setDefaultCharacterEncoding(StandardCharsets.ISO_8859_1.name());
   if(rate)LoginRateLimiter.rateLimited(response);else SecurityConfig.problem(response,401,"UNAUTHENTICATED");
   byte[] bytes=response.getContentAsByteArray();
   String decoded=StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(bytes)).toString();
   assertEquals(rate?"Quá nhiều lần đăng nhập.":"Yêu cầu bị từ chối.",mapper.readTree(decoded).get("detail").asText());
   assertEquals(StandardCharsets.UTF_8.name(),response.getCharacterEncoding());assertTrue(response.getContentType().toLowerCase().contains("charset=utf-8"));
   assertEquals(rate?429:401,response.getStatus());
  }
 }
}

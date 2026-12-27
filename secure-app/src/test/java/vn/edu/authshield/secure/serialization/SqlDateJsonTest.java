package vn.edu.authshield.secure.serialization;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;
class SqlDateJsonTest {
 @Test void calendarDaysAtUtcPlusSevenStayDatesAndTimestampSerializationIsUnchanged(){
  TimeZone before=TimeZone.getDefault();
  try{
   TimeZone.setDefault(TimeZone.getTimeZone("Asia/Ho_Chi_Minh"));
   var ordinary=JsonMapper.builder().build();var fixed=JsonMapper.builder().addModule(new SqlDateJsonConfiguration().sqlDateCalendarModule()).build();
   var timestamp=java.sql.Timestamp.from(Instant.parse("2027-08-01T00:00:00Z"));
   var values=Map.of("start_date",java.sql.Date.valueOf("2027-08-01"),"end_date",java.sql.Date.valueOf("2028-01-31"),"event_at",timestamp);
   var result=fixed.readTree(fixed.writeValueAsString(values));
   assertEquals("2027-08-01",result.get("start_date").asText());assertEquals("2028-01-31",result.get("end_date").asText());
   assertEquals(ordinary.readTree(ordinary.writeValueAsString(timestamp)),result.get("event_at"));
  }finally{TimeZone.setDefault(before);}
 }
}

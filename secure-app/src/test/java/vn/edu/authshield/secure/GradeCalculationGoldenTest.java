package vn.edu.authshield.secure;
import java.math.BigDecimal;
import java.nio.file.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class GradeCalculationGoldenTest {
 @Test void matchesEveryFrozenGoldenCase()throws Exception{
  Path dataset=Path.of(System.getProperty("basedir",".")).toAbsolutePath().getParent().resolve("docs/spec/golden/grade_calculation_golden.csv");
  var lines=Files.readAllLines(dataset);assertEquals(6,lines.size(),"Expected five frozen baseline cases plus header");
  for(String line:lines.subList(1,lines.size())){var row=line.split(",");var actual=GradeService.calculate(new BigDecimal(row[3]),new BigDecimal(row[4]),Boolean.parseBoolean(row[7]),new BigDecimal(row[5]),new BigDecimal(row[6]));
   assertEquals(0,new BigDecimal(row[8]).compareTo(actual.average()),row[0]+" average");assertEquals(row[9],actual.rank(),row[0]+" rank");}
 }
 @Test void halfUpAndMinimumComponentThresholds(){
  var halfway=GradeService.calculate(new BigDecimal("7.95"),new BigDecimal("7.95"),false,new BigDecimal("7.95"),new BigDecimal("7.95"));
  assertEquals(new BigDecimal("8.0"),halfway.average());assertEquals("GIOI",halfway.rank());
  var below=GradeService.calculate(new BigDecimal("7.94"),new BigDecimal("7.94"),false,new BigDecimal("7.94"),new BigDecimal("7.94"));
  assertEquals(new BigDecimal("7.9"),below.average());assertEquals("KHA",below.rank());
  var low=GradeService.calculate(3,10,false,10,10);assertEquals("YEU",low.rank());
  var exempt=GradeService.calculate(8,0,true,8,8);assertEquals(new BigDecimal("8.0"),exempt.average());assertEquals("GIOI",exempt.rank());
 }
}

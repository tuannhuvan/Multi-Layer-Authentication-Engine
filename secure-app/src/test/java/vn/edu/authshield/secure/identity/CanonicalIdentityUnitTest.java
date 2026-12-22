package vn.edu.authshield.secure.identity;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.edu.authshield.secure.AccountService;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
/** Tests DB-identity use, not an emulation or assertion of MariaDB collation semantics. */
class CanonicalIdentityUnitTest {
 @Test void caseAccentAndTrailingSpaceAliasesUseTheIdentityReturnedByTheDatabase(){
  var jdbc=mock(JdbcTemplate.class);var account=Map.<String,Object>of("username","gv_kiem_pho_ht_01","enabled",true,"is_admin",false,"full_name","Giáo viên","default_scope","TEACHER");
  for(String spelling:List.of("gv_kiem_pho_ht_01","GV_KIEM_PHO_HT_01","gv_kiêm_pho_ht_01 "))when(jdbc.queryForList(anyString(),eq(spelling))).thenReturn(List.of(account));
  var service=new AccountService(jdbc);assertEquals("gv_kiem_pho_ht_01",service.requireActiveUsername("gv_kiêm_pho_ht_01 "));assertTrue(service.sameIdentity("GV_KIEM_PHO_HT_01","gv_kiêm_pho_ht_01 "));
  verify(jdbc,atLeastOnce()).queryForList(anyString(),eq("gv_kiêm_pho_ht_01 "));
 }
}

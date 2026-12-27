package vn.edu.authshield.secure;
import org.flywaydb.core.Flyway;
/** Runs additive migrations without starting HTTP, sessions, or application seed data. */
public final class DatabaseMigrator {
 private DatabaseMigrator(){}
 public static void main(String[] args){
  String url=required("AUTHSHIELD_DB_URL"),user=required("AUTHSHIELD_MIGRATION_USER"),password=required("AUTHSHIELD_MIGRATION_PASSWORD");
  if(!url.equals("jdbc:mariadb://127.0.0.1:13326/authshield_staging"))throw new IllegalArgumentException("Only the dedicated local staging database is allowed");
  if(!user.equals("authshield_sm_migrate"))throw new IllegalArgumentException("Use the schema-scoped migration account");
  Flyway.configure().dataSource(url,user,password).locations("classpath:db/migration").cleanDisabled(true).baselineOnMigrate(false).load().migrate();
 }
 private static String required(String name){String value=System.getenv(name);if(value==null||value.isBlank())throw new IllegalStateException("Missing required migration environment setting: "+name);return value;}
}

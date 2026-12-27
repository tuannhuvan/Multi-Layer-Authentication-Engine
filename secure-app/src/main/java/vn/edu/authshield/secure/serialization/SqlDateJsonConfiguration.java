package vn.edu.authshield.secure.serialization;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.core.JsonGenerator;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JacksonModule;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.ValueSerializer;
import tools.jackson.databind.module.SimpleModule;
/** A SQL DATE represents a calendar day, never an instant in the server time zone. */
@Configuration
public class SqlDateJsonConfiguration {
 @Bean public JacksonModule sqlDateCalendarModule(){
  var module=new SimpleModule("AuthShield SQL calendar dates");
  module.addSerializer(java.sql.Date.class,new ValueSerializer<java.sql.Date>(){
   @Override public void serialize(java.sql.Date value,JsonGenerator generator,SerializationContext context)throws JacksonException{
    generator.writeString(value.toLocalDate().toString());
   }
  });
  return module;
 }
}

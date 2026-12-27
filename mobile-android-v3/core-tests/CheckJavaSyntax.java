import javax.tools.*;
import com.sun.source.util.JavacTask;
import java.nio.file.*;
import java.util.*;

/** Syntax parsing only: explicitly not an Android compile, lint or device test. */
class CheckJavaSyntax {
 public static void main(String[] args)throws Exception{
  var compiler=ToolProvider.getSystemJavaCompiler();
  var diagnostics=new DiagnosticCollector<JavaFileObject>();
  try(var files=compiler.getStandardFileManager(diagnostics,null,java.nio.charset.StandardCharsets.UTF_8)){
   List<java.io.File> sources=new ArrayList<>();try(var paths=Files.walk(Path.of(args[0]))){paths.filter(path->path.toString().endsWith(".java")).forEach(path->sources.add(path.toFile()));}
   JavacTask task=(JavacTask)compiler.getTask(null,files,diagnostics,List.of("-proc:none","--release","17"),null,files.getJavaFileObjectsFromFiles(sources));
   task.parse();
   for(var diagnostic:diagnostics.getDiagnostics())if(diagnostic.getKind()==Diagnostic.Kind.ERROR)throw new IllegalStateException(diagnostic.toString());
   System.out.println("Java syntax valid for "+sources.size()+" native source files; Android type/linkage compilation still pending SDK license.");
  }
 }
}

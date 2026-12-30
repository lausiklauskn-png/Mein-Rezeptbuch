import java.io.*; import java.nio.charset.StandardCharsets; import java.util.Base64;
/** Hält den echten HandyLager für die Proben: je Zeile ein Aufruf (Felder mit Tabulator), je Zeile eine Antwort. */
public class Halter {
    public static void main(String[] a) throws Exception {
        HandyLager l = new HandyLager(new File(a[0])); BufferedReader r = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8)); PrintStream o = new PrintStream(System.out, true, "UTF-8"); String z;
        while ((z = r.readLine()) != null) { String[] f = z.split("\t", -1); byte[] b = f[5].isEmpty() ? null : Base64.getDecoder().decode(f[5]); HandyLager.Antwort w;
            try { w = f[0].equals("POST") ? l.anlegen(f[3], f[2]) : l.ruf(f[0], f[1], f[2], Long.parseLong(f[4]), b); } catch (Exception e) { w = new HandyLager.Antwort(500, 0, new byte[0]); }
            o.println(w.status + "\t" + w.stand + "\t" + Base64.getEncoder().encodeToString(w.bytes)); }
    }
}

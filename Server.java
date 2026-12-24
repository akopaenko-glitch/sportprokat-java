import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;

/**
 * СпортПрокат — сервер курсового проекта.
 * Чистая Java (JDK 17): HTTP из com.sun.net.httpserver, БД через JDBC.
 * Без Spring, без сервлет-контейнера, без ORM.
 */
public class Server {

    static final int PORT = Integer.parseInt(env("PORT", "8080"));
    static final Path WEB = Path.of(env("WEB_ROOT", "web")).toAbsolutePath().normalize();
    static final String DB_URL = env("DB_URL", "jdbc:mysql://localhost:3306/sport_prokat"
            + "?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Europe/Moscow"
            + "&allowPublicKeyRetrieval=true&useSSL=false");
    static final String DB_USER = env("DB_USER", "root");
    static final String DB_PASS = env("DB_PASS", "mysql");
    static final DateTimeFormatter SQL_DT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    static final DateTimeFormatter ISO_DT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    public static void main(String[] args) throws Exception {
        Class.forName("com.mysql.cj.jdbc.Driver");
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/api", Server::api);   // ловит и /api, и /api/index.php
        server.createContext("/", Server::staticFiles);
        server.setExecutor(Executors.newFixedThreadPool(16));
        server.start();
        System.out.println("СпортПрокат запущен: http://localhost:" + PORT + "/");
        System.out.println("Статика: " + WEB);
        System.out.println("Остановка: Ctrl+C");
    }

    static String env(String k, String d) {
        String v = System.getenv(k);
        return (v == null || v.isBlank()) ? d : v;
    }

    /* ================= исключения и ответы ================= */

    static final class Api extends RuntimeException {
        final int code;
        Api(String m, int code) { super(m); this.code = code; }
    }
    static void fail(String m) { throw new Api(m, 409); }
    static void bad(String m) { throw new Api(m, 400); }
    static void unauth() { throw new Api("Требуется вход в систему", 401); }
    static void forbid() { throw new Api("Недостаточно прав для операции", 403); }

    static Map<String, String> q(HttpExchange ex) {
        Map<String, String> m = new LinkedHashMap<>();
        String s = ex.getRequestURI().getRawQuery();
        if (s == null) return m;
        for (String pair : s.split("&")) {
            int i = pair.indexOf('=');
            if (i < 0) continue;
            m.put(URLDecoder.decode(pair.substring(0, i), StandardCharsets.UTF_8),
                  URLDecoder.decode(pair.substring(i + 1), StandardCharsets.UTF_8));
        }
        return m;
    }

    static void json(HttpExchange ex, int code, Object payload) throws IOException {
        byte[] data = Jw.write(payload).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.getResponseHeaders().set("Cache-Control", "no-store");
        ex.sendResponseHeaders(code, data.length);
        try (OutputStream os = ex.getResponseBody()) { os.write(data); }
    }

    static Map<String, Object> err(String m) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("error", m);
        return x;
    }

    static Map<String, Object> ok() {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("ok", true);
        return x;
    }

    static Map<String, Object> bodyJson(HttpExchange ex) throws IOException {
        String s = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        Object o = Jw.parse(s);
        return o instanceof Map ? castMap(o) : new LinkedHashMap<>();
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> castMap(Object o) { return (Map<String, Object>) o; }

    static void staticFiles(HttpExchange ex) throws IOException {
        try {
            String p = ex.getRequestURI().getPath();
            if (p.equals("/") || p.isEmpty()) p = "/index.html";
            Path file = WEB.resolve(p.substring(1)).normalize();
            if (!file.startsWith(WEB) || !Files.isRegularFile(file)) {
                byte[] m = "404".getBytes(StandardCharsets.UTF_8);
                ex.sendResponseHeaders(404, m.length);
                try (OutputStream os = ex.getResponseBody()) { os.write(m); }
                return;
            }
            ex.getResponseHeaders().set("Content-Type", mime(file));
            ex.getResponseHeaders().set("Cache-Control", "no-cache");
            ex.sendResponseHeaders(200, Files.size(file));
            try (OutputStream os = ex.getResponseBody()) { Files.copy(file, os); }
        } finally { ex.close(); }
    }

    static String mime(Path f) {
        String n = f.getFileName().toString().toLowerCase();
        if (n.endsWith(".html")) return "text/html; charset=utf-8";
        if (n.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (n.endsWith(".css")) return "text/css; charset=utf-8";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".webp")) return "image/webp";
        if (n.endsWith(".gif")) return "image/gif";
        if (n.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    /* ================= сессии ================= */

    record Ses(long id, String login, String fullName, String role, Long clientId) {
        boolean staff() { return "OPERATOR".equals(role) || "ADMIN".equals(role); }
        boolean admin() { return "ADMIN".equals(role); }
        boolean client() { return "CLIENT".equals(role); }
    }

    static final String COOKIE = "SPSESSION";
    static final Map<String, Object[]> STORE = new ConcurrentHashMap<>(); // token -> {Ses, expires}

    static String cookie(HttpExchange ex, String name) {
        for (String h : ex.getRequestHeaders().getOrDefault("Cookie", List.of()))
            for (String part : h.split(";")) {
                String p = part.trim();
                if (p.startsWith(name + "=")) return p.substring(name.length() + 1);
            }
        return null;
    }

    static void setCookie(HttpExchange ex, String value, long maxAge) {
        ex.getResponseHeaders().add("Set-Cookie",
                COOKIE + "=" + value + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAge);
    }

    static Ses session(HttpExchange ex) {
        String t = cookie(ex, COOKIE);
        if (t == null) return null;
        Object[] e = STORE.get(t);
        if (e == null) return null;
        if ((long) e[1] < System.currentTimeMillis()) { STORE.remove(t); return null; }
        return (Ses) e[0];
    }

    static String startSession(Ses s) {
        byte[] raw = new byte[32];
        new SecureRandom().nextBytes(raw);
        String t = HexFormat.of().formatHex(raw);
        STORE.put(t, new Object[]{s, System.currentTimeMillis() + 8L * 3600 * 1000});
        return t;
    }

    static Ses require(HttpExchange ex) {
        Ses s = session(ex);
        if (s == null) unauth();
        return s;
    }

    static Ses requireStaff(HttpExchange ex) {
        Ses s = require(ex);
        if (!s.staff()) forbid();
        return s;
    }

    static Ses requireAdmin(HttpExchange ex) {
        Ses s = require(ex);
        if (!s.admin()) forbid();
        return s;
    }

    static Ses loadUser(Connection c, long uid) throws SQLException {
        return one(c, "SELECT u.id,u.login,u.full_name,r.name AS role,cl.id AS client_id"
                + " FROM users u JOIN roles r ON r.id=u.role_id LEFT JOIN clients cl ON cl.user_id=u.id"
                + " WHERE u.id=? AND u.is_active=1",
                r -> new Ses(r.getLong("id"), r.getString("login"), r.getString("full_name"),
                        r.getString("role"),
                        r.getObject("client_id") == null ? null : r.getLong("client_id")),
                uid);
    }

    /* ================= пароли ================= */

    static String hashPassword(String p) {
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        byte[] dk = pbkdf2(p, salt, 120000);
        return "pbkdf2$120000$" + Base64.getEncoder().encodeToString(salt)
                + "$" + Base64.getEncoder().encodeToString(dk);
    }

    static boolean verifyPassword(String p, String stored) {
        if (stored == null || stored.isEmpty()) return false;
        if (stored.startsWith("pbkdf2$")) {
            String[] a = stored.split("\\$");
            if (a.length != 4) return false;
            try {
                byte[] salt = Base64.getDecoder().decode(a[2]);
                byte[] want = Base64.getDecoder().decode(a[3]);
                return MessageDigest.isEqual(want, pbkdf2(p, salt, Integer.parseInt(a[1])));
            } catch (RuntimeException e) { return false; }
        }
        return stored.equalsIgnoreCase(sha256(p)); // демо-хэши из schema.sql
    }

    static boolean legacy(String stored) { return stored != null && !stored.startsWith("pbkdf2$"); }

    static byte[] pbkdf2(String p, byte[] salt, int it) {
        try {
            PBEKeySpec spec = new PBEKeySpec(p.toCharArray(), salt, it, 256);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    static String sha256(String s) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder();
            for (byte x : d) b.append(String.format("%02x", x));
            return b.toString();
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    /* ================= тарифы и время ================= */

    static final Object[][] TIERS = {
            {720, "price_month", "Месяц"}, {168, "price_week", "Неделя"}, {72, "price_d3", "3 суток"},
            {48, "price_d2", "2 суток"}, {24, "price_d1", "Сутки"}, {11, "price_day", "День"}};

    static long hoursBetween(String a, String b) {
        long sec = Duration.between(parseDt(a), parseDt(b)).getSeconds();
        return Math.max(1, (long) Math.ceil(sec / 3600.0));
    }

    static double priceFor(Map<String, Object> t, long h) {
        double best = d(t.get("hour")) * h;
        for (Object[] x : TIERS) {
            double p = d(t.get((String) x[1]));
            if (h >= (int) x[0] && p > 0 && p < best) best = p;
        }
        return best;
    }

    static LocalDateTime parseDt(String s) {
        String v = s.trim().replace('T', ' ');
        if (v.length() == 16) v += ":00";
        return LocalDateTime.parse(v, SQL_DT);
    }

    static String toSql(String s) { return parseDt(s).format(SQL_DT); }

    static String liveStatus(String status, String plannedEnd) {
        if ("ACTIVE".equals(status) && plannedEnd != null && parseDt(plannedEnd).isBefore(LocalDateTime.now()))
            return "OVERDUE";
        return status;
    }

    /* ================= JDBC-помощники ================= */

    interface RM<T> { T map(ResultSet r) throws SQLException; }

    static void bind(PreparedStatement ps, Object[] p) throws SQLException {
        for (int i = 0; i < p.length; i++) {
            Object v = p[i];
            if (v == null) ps.setNull(i + 1, Statement.RETURN_GENERATED_KEYS);
            else if (v instanceof Integer x) ps.setInt(i + 1, x);
            else if (v instanceof Long x) ps.setLong(i + 1, x);
            else if (v instanceof Double x) ps.setDouble(i + 1, x);
            else if (v instanceof Boolean x) ps.setBoolean(i + 1, x);
            else ps.setString(i + 1, String.valueOf(v));
        }
    }

    static <T> List<T> list(Connection c, String sql, RM<T> m, Object... p) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, p);
            try (ResultSet r = ps.executeQuery()) {
                List<T> out = new ArrayList<>();
                while (r.next()) out.add(m.map(r));
                return out;
            }
        }
    }

    static <T> T one(Connection c, String sql, RM<T> m, Object... p) throws SQLException {
        List<T> l = list(c, sql, m, p);
        return l.isEmpty() ? null : l.get(0);
    }

    static int up(Connection c, String sql, Object... p) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) { bind(ps, p); return ps.executeUpdate(); }
    }

    static long ins(Connection c, String sql, Object... p) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            bind(ps, p);
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) { return k.next() ? k.getLong(1) : 0; }
        }
    }

    static double num1(Connection c, String sql, Object... p) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, p);
            try (ResultSet r = ps.executeQuery()) { return r.next() ? r.getDouble(1) : 0; }
        }
    }

    static String str1(Connection c, String sql, Object... p) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            bind(ps, p);
            try (ResultSet r = ps.executeQuery()) { return r.next() ? r.getString(1) : null; }
        }
    }

    static String ph(int n) { return String.join(",", java.util.Collections.nCopies(n, "?")); }

    static String iso(Timestamp t) { return t == null ? null : t.toLocalDateTime().format(ISO_DT); }

    static double d(Object o) {
        if (o instanceof Number n) return n.doubleValue();
        try { return Double.parseDouble(String.valueOf(o)); } catch (Exception e) { return 0; }
    }
    static long l(Object o) {
        if (o instanceof Number n) return n.longValue();
        try { return (long) Double.parseDouble(String.valueOf(o)); } catch (Exception e) { return 0; }
    }
    static String s(Object o) { return o == null ? "" : String.valueOf(o); }
    static boolean b(Object o) {
        if (o instanceof Boolean x) return x;
        if (o instanceof Number n) return n.doubleValue() != 0;
        String v = s(o);
        return "true".equalsIgnoreCase(v) || "1".equals(v);
    }
    @SuppressWarnings("unchecked")
    static List<Object> lst(Object o) { return o instanceof List ? (List<Object>) o : new ArrayList<>(); }

    /* ================= диспетчер ================= */

    static void api(HttpExchange ex) {
        try {
            String route = q(ex).getOrDefault("r", "");
            boolean read = route.equals("bootstrap") || route.equals("liquidity");
            Map<String, Object> in = "POST".equalsIgnoreCase(ex.getRequestMethod()) ? bodyJson(ex) : Map.of();
            Ses ses = session(ex);
            try (Connection c = DriverManager.getConnection(DB_URL, DB_USER, DB_PASS)) {
                if (!read) c.setAutoCommit(false);
                try {
                    Object out = dispatch(route, c, ses, ex, in);
                    if (!read) c.commit();
                    json(ex, 200, out);
                } catch (Exception e) {
                    if (!read) try { c.rollback(); } catch (SQLException ignore) { }
                    if (e instanceof Api a) json(ex, a.code, err(a.getMessage()));
                    else json(ex, 500, err(String.valueOf(e.getMessage())));
                }
            }
        } catch (Exception e) {
            try { json(ex, 500, err("server: " + e)); } catch (Exception ignore) { }
        } finally { ex.close(); }
    }

    static Object dispatch(String r, Connection c, Ses ses, HttpExchange ex, Map<String, Object> in)
            throws Exception {
        switch (r) {
            case "bootstrap": return bootstrap(c, ses);
            case "liquidity": return liquidity(c, ex);
            case "auth.register": return authRegister(c, ex, in);
            case "auth.login": return authLogin(c, ex, in);
            case "auth.logout": return authLogout(ex);
            case "rental.create": return rentalCreate(c, ex, in);
            case "rental.pay": return rentalPay(c, ex, in);
            case "rental.issue": return rentalIssue(c, ex, in);
            case "rental.return": return rentalReturn(c, ex, in);
            case "rental.extend": return rentalExtend(c, ex, in);
            case "rental.cancel": return rentalCancel(c, ex, in);
            case "equipment.add": return equipmentAdd(c, ex, in);
            case "equipment.status": return equipmentStatus(c, ex, in);
            case "equipment.photo": return equipmentPhoto(c, ex);
            case "equipment.photoUrl": return equipmentPhotoUrl(c, in);
            case "photo.bulk": return photoBulk(c, in);
            case "maintenance.close": return maintenanceClose(c, ex, in);
            case "demo.reset": return demoReset(c, ex);
            default: throw new Api("Неизвестный маршрут: " + r, 404);
        }
    }

    /* ================= чтение ================= */

    static Object bootstrap(Connection c, Ses ses) throws SQLException {
        Map<String, Object> db = new LinkedHashMap<>();
        if (ses == null) { db.put("me", null); }
        else {
            Map<String, Object> me = new LinkedHashMap<>();
            me.put("id", ses.id()); me.put("login", ses.login()); me.put("fullName", ses.fullName());
            me.put("role", ses.role()); me.put("clientId", ses.clientId());
            db.put("me", me);
        }
        db.put("categories", list(c, "SELECT id,name,icon,description,photo FROM categories ORDER BY id", r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getLong("id")); m.put("name", r.getString("name")); m.put("icon", r.getString("icon"));
            m.put("desc", r.getString("description")); m.put("photo", r.getString("photo"));
            return m;
        }));
        db.put("tariffs", list(c, "SELECT * FROM tariffs ORDER BY id", r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getLong("id")); m.put("categoryId", r.getLong("category_id"));
            m.put("name", r.getString("name")); m.put("hour", r.getDouble("price_per_hour"));
            m.put("day", r.getDouble("price_day")); m.put("d1", r.getDouble("price_d1"));
            m.put("d2", r.getDouble("price_d2")); m.put("d3", r.getDouble("price_d3"));
            m.put("week", r.getDouble("price_week")); m.put("month", r.getDouble("price_month"));
            m.put("deposit", r.getDouble("deposit_amount"));
            return m;
        }));
        db.put("equipment", list(c, "SELECT * FROM equipment ORDER BY id", r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getLong("id")); m.put("serial", r.getString("serial_number"));
            m.put("model", r.getString("model")); m.put("categoryId", r.getLong("category_id"));
            m.put("tariffId", r.getLong("tariff_id")); m.put("status", r.getString("status"));
            m.put("note", r.getString("condition_note")); m.put("photo", r.getString("photo"));
            return m;
        }));
        db.put("stock", list(c, "SELECT model, category_id, COUNT(*) AS total,"
                + " SUM(status='AVAILABLE') AS available, SUM(status='RENTED') AS rented,"
                + " SUM(status='MAINTENANCE') AS maintenance, SUM(status='WRITTEN_OFF') AS writtenOff"
                + " FROM equipment GROUP BY model, category_id ORDER BY model", r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("model", r.getString("model")); m.put("categoryId", r.getLong("category_id"));
            m.put("total", r.getLong("total")); m.put("available", r.getLong("available"));
            m.put("rented", r.getLong("rented")); m.put("maintenance", r.getLong("maintenance"));
            m.put("writtenOff", r.getLong("writtenOff"));
            return m;
        }));

        boolean staff = ses != null && ses.staff();
        Long cid = ses == null ? null : ses.clientId();
        if (staff || cid != null) {
            String where = staff ? "" : " WHERE client_id=" + cid;
            List<Map<String, Object>> rentals = list(c, "SELECT * FROM rentals" + where + " ORDER BY id", r -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r.getLong("id")); m.put("clientId", r.getLong("client_id"));
                m.put("createdBy", r.getLong("created_by_user_id"));
                m.put("start", iso(r.getTimestamp("start_date_time")));
                m.put("plannedEnd", iso(r.getTimestamp("planned_end_date_time")));
                m.put("factEnd", iso(r.getTimestamp("fact_end_date_time")));
                m.put("status", r.getString("status")); m.put("cost", r.getDouble("total_cost"));
                m.put("deposit", r.getDouble("deposit_amount")); m.put("comment", r.getString("comment"));
                m.put("items", new ArrayList<Map<String, Object>>());
                return m;
            });
            List<Map<String, Object>> items = list(c,
                    "SELECT rental_id,equipment_id,price_per_hour FROM rental_items ORDER BY id", r -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("rentalId", r.getLong("rental_id")); m.put("equipmentId", r.getLong("equipment_id"));
                        m.put("pricePerHour", r.getDouble("price_per_hour"));
                        return m;
                    });
            for (Map<String, Object> rr : rentals) {
                List<Map<String, Object>> mine = new ArrayList<>();
                for (Map<String, Object> it : items) if (l(it.get("rentalId")) == l(rr.get("id"))) mine.add(it);
                rr.put("items", mine);
            }
            db.put("rentals", rentals);

            List<Long> ids = new ArrayList<>();
            for (Map<String, Object> rr : rentals) ids.add(l(rr.get("id")));
            if (ids.isEmpty()) db.put("payments", new ArrayList<>());
            else db.put("payments", list(c, "SELECT * FROM payments WHERE rental_id IN (" + ph(ids.size())
                    + ") ORDER BY id", Server::payRow, ids.toArray()));

            db.put("clients", staff
                    ? list(c, "SELECT id,full_name,phone,passport_number FROM clients ORDER BY id", Server::clientRow)
                    : list(c, "SELECT id,full_name,phone,passport_number FROM clients WHERE id=" + cid, Server::clientRow));
        } else {
            db.put("rentals", new ArrayList<>());
            db.put("payments", new ArrayList<>());
            db.put("clients", new ArrayList<>());
        }
        db.put("maintenance", staff
                ? list(c, "SELECT * FROM maintenance ORDER BY id", Server::maintRow)
                : new ArrayList<>());
        return db;
    }

    static Map<String, Object> payRow(ResultSet r) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getLong("id")); m.put("rentalId", r.getLong("rental_id"));
        m.put("amount", r.getDouble("amount")); m.put("type", r.getString("payment_type"));
        m.put("method", r.getString("payment_method")); m.put("status", r.getString("status"));
        m.put("createdAt", iso(r.getTimestamp("created_at")));
        return m;
    }

    static Map<String, Object> clientRow(ResultSet r) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getLong("id")); m.put("fullName", r.getString("full_name"));
        m.put("phone", r.getString("phone")); m.put("passport", r.getString("passport_number"));
        return m;
    }

    static Map<String, Object> maintRow(ResultSet r) throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getLong("id")); m.put("equipmentId", r.getLong("equipment_id"));
        m.put("description", r.getString("defect_description")); m.put("cost", r.getDouble("repair_cost"));
        m.put("status", r.getString("status")); m.put("createdAt", iso(r.getTimestamp("created_at")));
        m.put("closedAt", iso(r.getTimestamp("closed_at")));
        return m;
    }

    static Object liquidity(Connection c, HttpExchange ex) throws SQLException {
        requireAdmin(ex);
        int days = (int) l(q(ex).getOrDefault("days", "30"));
        String from = days > 0
                ? LocalDateTime.now().minusDays(days).format(SQL_DT)
                : "1970-01-01 00:00:00";
        String sql = "SELECT e.id, e.serial_number AS serial, e.model, e.category_id AS categoryId, e.status,"
                + " COUNT(r.id) AS rentalsCount,"
                + " COALESCE(SUM(GREATEST(1, TIMESTAMPDIFF(HOUR, r.start_date_time,"
                + "   COALESCE(r.fact_end_date_time, r.planned_end_date_time)))),0) AS hoursTotal,"
                + " COALESCE(SUM(r.total_cost * ri.price_per_hour / NULLIF(rs.rate_sum,0)),0) AS revenue"
                + " FROM equipment e"
                + " LEFT JOIN rental_items ri ON ri.equipment_id = e.id"
                + " LEFT JOIN rentals r ON r.id = ri.rental_id AND r.status IN ('ACTIVE','RETURNED')"
                + "   AND r.start_date_time >= ?"
                + " LEFT JOIN (SELECT rental_id, SUM(price_per_hour) AS rate_sum FROM rental_items"
                + "   GROUP BY rental_id) rs ON rs.rental_id = r.id"
                + " GROUP BY e.id, e.serial_number, e.model, e.category_id, e.status"
                + " ORDER BY rentalsCount DESC, revenue DESC, e.serial_number";
        List<Map<String, Object>> units = list(c, sql, r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getLong("id")); m.put("serial", r.getString("serial"));
            m.put("model", r.getString("model")); m.put("categoryId", r.getLong("categoryId"));
            m.put("status", r.getString("status")); m.put("rentalsCount", r.getLong("rentalsCount"));
            m.put("hoursTotal", r.getLong("hoursTotal")); m.put("revenue", r.getDouble("revenue"));
            return m;
        }, from);

        String minStart = str1(c, "SELECT MIN(start_date_time) FROM rentals");
        long spanH;
        if (days > 0) spanH = days * 24L;
        else {
            long base = minStart == null ? System.currentTimeMillis() - 86400000L
                    : Timestamp.valueOf(minStart).getTime();
            spanH = Math.max(24, (long) Math.ceil((System.currentTimeMillis() - base) / 3600000.0));
        }
        Map<String, Map<String, Object>> models = new LinkedHashMap<>();
        Map<Long, Map<String, Object>> cats = new LinkedHashMap<>();
        for (Map<String, Object> u : units) {
            u.put("utilization", Math.min(100.0, Math.round(l(u.get("hoursTotal")) * 1000.0 / spanH) / 10.0));
            String model = s(u.get("model"));
            Map<String, Object> mm = models.computeIfAbsent(model, k -> {
                Map<String, Object> x = new LinkedHashMap<>();
                x.put("model", k); x.put("categoryId", u.get("categoryId"));
                x.put("units", 0L); x.put("rentalsCount", 0L); x.put("hoursTotal", 0L); x.put("revenue", 0.0);
                return x;
            });
            mm.put("units", l(mm.get("units")) + 1);
            mm.put("rentalsCount", l(mm.get("rentalsCount")) + l(u.get("rentalsCount")));
            mm.put("hoursTotal", l(mm.get("hoursTotal")) + l(u.get("hoursTotal")));
            mm.put("revenue", d(mm.get("revenue")) + d(u.get("revenue")));
            long cc = l(u.get("categoryId"));
            Map<String, Object> cm = cats.computeIfAbsent(cc, k -> {
                Map<String, Object> x = new LinkedHashMap<>();
                x.put("categoryId", k);
                x.put("rentalsCount", 0L); x.put("hoursTotal", 0L); x.put("revenue", 0.0);
                return x;
            });
            cm.put("rentalsCount", l(cm.get("rentalsCount")) + l(u.get("rentalsCount")));
            cm.put("hoursTotal", l(cm.get("hoursTotal")) + l(u.get("hoursTotal")));
            cm.put("revenue", d(cm.get("revenue")) + d(u.get("revenue")));
        }
        List<Map<String, Object>> modelList = new ArrayList<>(models.values());
        modelList.sort((a, b2) -> {
            int cmp = Long.compare(l(b2.get("rentalsCount")), l(a.get("rentalsCount")));
            return cmp != 0 ? cmp : Double.compare(d(b2.get("revenue")), d(a.get("revenue")));
        });
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("days", days); out.put("spanHours", spanH); out.put("units", units);
        out.put("models", modelList); out.put("categories", new ArrayList<>(cats.values()));
        return out;
    }

    /* ================= авторизация ================= */

    static Object authRegister(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        String login = s(in.get("login")).trim(), pass = s(in.get("password"));
        String name = s(in.get("fullName")).trim(), phone = s(in.get("phone")).trim();
        if (login.length() < 3) bad("Логин — минимум 3 символа");
        if (pass.length() < 6) bad("Пароль — минимум 6 символов");
        if (name.length() < 3) bad("Укажите ФИО");
        if (phone.replaceAll("\\D", "").length() < 10) bad("Телефон — минимум 10 цифр");
        if (one(c, "SELECT id FROM users WHERE LOWER(login)=LOWER(?)", r -> r.getLong(1), login) != null)
            fail("Такой логин уже занят");
        long roleId = (long) num1(c, "SELECT id FROM roles WHERE name='CLIENT'");
        long uid = ins(c, "INSERT INTO users (login,password_hash,full_name,role_id) VALUES (?,?,?,?)",
                login, hashPassword(pass), name, roleId);
        up(c, "INSERT INTO clients (user_id,full_name,phone,email,passport_number) VALUES (?,?,?,?,?)",
                uid, name, phone, s(in.get("email")).trim(), s(in.get("passport")).trim());
        Ses ns = loadUser(c, uid);
        setCookie(ex, startSession(ns), 8 * 3600);
        Map<String, Object> out = ok();
        out.put("role", ns.role()); out.put("login", ns.login()); out.put("fullName", ns.fullName());
        return out;
    }

    static Object authLogin(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        String login = s(in.get("login")).trim(), pass = s(in.get("password"));
        Map<String, Object> u = one(c,
                "SELECT u.id,u.password_hash,u.is_active,u.full_name,r.name AS role"
                        + " FROM users u JOIN roles r ON r.id=u.role_id WHERE LOWER(u.login)=LOWER(?)",
                r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", r.getLong("id")); m.put("hash", r.getString("password_hash"));
                    m.put("active", r.getBoolean("is_active")); m.put("fullName", r.getString("full_name"));
                    m.put("role", r.getString("role"));
                    return m;
                }, login);
        if (u == null || !b(u.get("active"))) throw new Api("Неверный логин или пароль", 401);
        String stored = s(u.get("hash"));
        if (!verifyPassword(pass, stored)) throw new Api("Неверный логин или пароль", 401);
        if (legacy(stored)) up(c, "UPDATE users SET password_hash=? WHERE id=?", hashPassword(pass), l(u.get("id")));
        Ses ns = loadUser(c, l(u.get("id")));
        setCookie(ex, startSession(ns), 8 * 3600);
        Map<String, Object> out = ok();
        out.put("role", ns.role()); out.put("login", ns.login()); out.put("fullName", ns.fullName());
        return out;
    }

    static Object authLogout(HttpExchange ex) {
        String t = cookie(ex, COOKIE);
        if (t != null) STORE.remove(t);
        setCookie(ex, "", 0);
        return ok();
    }

    /* ================= аренды ================= */

    static Map<String, Object> rentalOr404(Connection c, long id) throws SQLException {
        Map<String, Object> r = one(c, "SELECT * FROM rentals WHERE id=?", rr -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", rr.getLong("id")); m.put("clientId", rr.getLong("client_id"));
            m.put("status", rr.getString("status")); m.put("cost", rr.getDouble("total_cost"));
            m.put("deposit", rr.getDouble("deposit_amount"));
            m.put("start", iso(rr.getTimestamp("start_date_time")));
            m.put("plannedEnd", iso(rr.getTimestamp("planned_end_date_time")));
            return m;
        }, id);
        if (r == null) throw new Api("Аренда не найдена", 404);
        r.put("items", list(c, "SELECT equipment_id FROM rental_items WHERE rental_id=? ORDER BY id",
                rr -> rr.getLong("equipment_id"), id));
        return r;
    }

    @SuppressWarnings("unchecked")
    static List<Long> itemIds(Map<String, Object> r) { return (List<Long>) r.get("items"); }

    static void own(Ses u, Map<String, Object> r) {
        if (u.client() && (u.clientId() == null || l(r.get("clientId")) != u.clientId())) fail("Это чужая аренда");
    }

    static Map<String, Object> tariffOf(Connection c, long eqId) throws SQLException {
        return one(c, "SELECT t.* FROM tariffs t JOIN equipment e ON e.tariff_id=t.id WHERE e.id=?", r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("hour", r.getDouble("price_per_hour")); m.put("deposit", r.getDouble("deposit_amount"));
            return m;
        }, eqId);
    }

    record Calc(long hours, double cost, double deposit) { }

    static Calc calc(Connection c, List<Long> ids, String start, String end) throws SQLException {
        long h = hoursBetween(start, end);
        double cost = 0, dep = 0;
        for (Long id : ids) {
            Map<String, Object> t = tariffOf(c, id);
            if (t == null) throw new Api("Тариф не найден", 409);
            cost += priceFor(t, h);
            dep += d(t.get("deposit"));
        }
        return new Calc(h, cost, dep);
    }

    static void addPayment(Connection c, long rid, double amount, String type, String method)
            throws SQLException {
        up(c, "INSERT INTO payments (rental_id,amount,payment_type,payment_method,status)"
                + " VALUES (?,?,?,?,'COMPLETED')", rid, amount, type, method);
    }

    static Object rentalCreate(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        Ses u = require(ex);
        List<Long> ids = new ArrayList<>();
        for (Object o : lst(in.get("equipmentIds"))) ids.add(l(o));
        String start = s(in.get("start")), end = s(in.get("plannedEnd"));
        if (ids.isEmpty() || start.isEmpty() || end.isEmpty()) bad("Не указан период или инвентарь");
        if (!parseDt(end).isAfter(parseDt(start))) bad("Время возврата должно быть позже начала");
        long clientId = u.client() ? (u.clientId() == null ? 0 : u.clientId()) : l(in.get("clientId"));
        if (clientId == 0) bad("У пользователя нет карточки клиента");

        List<Map<String, Object>> rows = list(c,
                "SELECT id,serial_number,status FROM equipment WHERE id IN (" + ph(ids.size()) + ") FOR UPDATE",
                r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", r.getLong("id")); m.put("serial", r.getString("serial_number"));
                    m.put("status", r.getString("status"));
                    return m;
                }, ids.toArray());
        if (rows.size() != new java.util.HashSet<>(ids).size()) fail("Часть инвентаря не найдена");
        for (Map<String, Object> e : rows)
            if (!"AVAILABLE".equals(e.get("status"))) fail("Инвентарь " + e.get("serial") + " недоступен");

        Calc cc = calc(c, ids, start, end);
        long rid = ins(c, "INSERT INTO rentals (client_id,created_by_user_id,start_date_time,"
                        + "planned_end_date_time,status,total_cost,deposit_amount,comment) VALUES (?,?,?,?,'NEW',?,?,?)",
                clientId, u.id(), toSql(start), toSql(end), cc.cost(), cc.deposit(), s(in.get("comment")));
        for (Long id : ids) {
            Map<String, Object> t = tariffOf(c, id);
            up(c, "INSERT INTO rental_items (rental_id,equipment_id,price_per_hour) VALUES (?,?,?)",
                    rid, id, d(t.get("hour")));
        }
        Map<String, Object> out = ok();
        out.put("id", rid); out.put("cost", cc.cost()); out.put("deposit", cc.deposit()); out.put("hours", cc.hours());
        return out;
    }

    static Object rentalPay(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        Ses u = require(ex);
        long id = l(in.get("id"));
        Map<String, Object> r = rentalOr404(c, id);
        own(u, r);
        if (!"NEW".equals(r.get("status"))) fail("Оплата возможна только для новой аренды");
        String method = "CASH".equals(s(in.get("method"))) ? "CASH" : "CARD";
        addPayment(c, id, d(r.get("cost")), "RENT", method);
        if (d(r.get("deposit")) > 0) addPayment(c, id, d(r.get("deposit")), "DEPOSIT", "CASH");
        up(c, "UPDATE rentals SET status='PAID' WHERE id=?", id);
        return ok();
    }

    static Object rentalIssue(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        requireStaff(ex);
        long id = l(in.get("id"));
        Map<String, Object> r = rentalOr404(c, id);
        if (!"PAID".equals(r.get("status"))) fail("Выдача возможна только после оплаты");
        for (Long eqId : itemIds(r)) {
            Map<String, Object> e = one(c, "SELECT status,serial_number FROM equipment WHERE id=? FOR UPDATE",
                    rr -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("status", rr.getString("status")); m.put("serial", rr.getString("serial_number"));
                        return m;
                    }, eqId);
            if (e == null || !"AVAILABLE".equals(e.get("status")))
                fail("Инвентарь " + (e == null ? eqId : e.get("serial")) + " недоступен");
        }
        for (Long eqId : itemIds(r)) up(c, "UPDATE equipment SET status='RENTED' WHERE id=?", eqId);
        up(c, "UPDATE rentals SET status='ACTIVE' WHERE id=?", id);
        return ok();
    }

    static Object rentalReturn(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        Ses u = requireStaff(ex);
        long id = l(in.get("id"));
        String fact = s(in.get("factEnd"));
        boolean damaged = b(in.get("damaged"));
        String desc = s(in.get("description")).trim();
        double dcost = Math.max(0, d(in.get("damageCost")));
        if (fact.isEmpty()) bad("Не указано фактическое время возврата");
        if (damaged && desc.isEmpty()) bad("Опишите повреждение");
        Map<String, Object> r = rentalOr404(c, id);
        String st = liveStatus(s(r.get("status")), s(r.get("plannedEnd")));
        if (!st.equals("ACTIVE") && !st.equals("OVERDUE")) fail("Возврат возможен только по активной аренде");
        if (parseDt(fact).isBefore(parseDt(s(r.get("start"))))) bad("Время возврата раньше начала аренды");

        List<Long> ids = itemIds(r);
        Calc cc = calc(c, ids, s(r.get("start")), fact);
        double extra = Math.max(0, cc.cost() - d(r.get("cost")));
        boolean late = parseDt(fact).isAfter(parseDt(s(r.get("plannedEnd"))));
        if (extra > 0) addPayment(c, id, extra, late ? "PENALTY" : "RENT", "CARD");
        if (damaged) {
            up(c, "INSERT INTO maintenance (equipment_id,created_by_user_id,defect_description,repair_cost,status)"
                    + " VALUES (?,?,?,?,'OPEN')", ids.get(0), u.id(), desc, dcost);
            if (dcost > 0) addPayment(c, id, dcost, "DAMAGE", "CARD");
        }
        for (Long eqId : ids)
            up(c, "UPDATE equipment SET status=? WHERE id=?", damaged ? "MAINTENANCE" : "AVAILABLE", eqId);
        up(c, "UPDATE payments SET status='REFUNDED' WHERE rental_id=? AND payment_type='DEPOSIT'"
                + " AND status='COMPLETED'", id);
        up(c, "UPDATE rentals SET status='RETURNED', fact_end_date_time=?, total_cost=? WHERE id=?",
                toSql(fact), cc.cost(), id);
        Map<String, Object> out = ok();
        out.put("extra", extra); out.put("factHours", cc.hours()); out.put("newCost", cc.cost());
        return out;
    }

    static Object rentalExtend(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        Ses u = require(ex);
        long id = l(in.get("id"));
        String end = s(in.get("plannedEnd"));
        if (end.isEmpty()) bad("Не указано новое время возврата");
        Map<String, Object> r = rentalOr404(c, id);
        own(u, r);
        String st = liveStatus(s(r.get("status")), s(r.get("plannedEnd")));
        if (!st.equals("ACTIVE") && !st.equals("OVERDUE")) fail("Продление возможно только для активной аренды");
        if (!parseDt(end).isAfter(parseDt(s(r.get("plannedEnd"))))) bad("Новое время должно быть позже текущего");
        Calc cc = calc(c, itemIds(r), s(r.get("start")), end);
        double diff = Math.max(0, cc.cost() - d(r.get("cost")));
        if (diff > 0) addPayment(c, id, diff, "RENT", "CARD");
        up(c, "UPDATE rentals SET planned_end_date_time=?, total_cost=?, status='ACTIVE' WHERE id=?",
                toSql(end), cc.cost(), id);
        Map<String, Object> out = ok();
        out.put("diff", diff);
        return out;
    }

    static Object rentalCancel(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        Ses u = require(ex);
        long id = l(in.get("id"));
        Map<String, Object> r = rentalOr404(c, id);
        own(u, r);
        String st = s(r.get("status"));
        if (!st.equals("NEW") && !st.equals("PAID")) fail("Отмена возможна только до выдачи");
        up(c, "UPDATE payments SET status='REFUNDED' WHERE rental_id=? AND status='COMPLETED'", id);
        up(c, "UPDATE rentals SET status='CANCELLED' WHERE id=?", id);
        return ok();
    }

    /* ================= парк, ТО, фото ================= */

    static Object equipmentAdd(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        requireAdmin(ex);
        String serial = s(in.get("serial")).trim(), model = s(in.get("model")).trim();
        long cid = l(in.get("categoryId"));
        if (serial.isEmpty() || model.isEmpty() || cid == 0) bad("Заполните номер, модель и категорию");
        if (one(c, "SELECT id FROM equipment WHERE LOWER(serial_number)=LOWER(?)", r -> r.getLong(1), serial) != null)
            fail("Такой серийный номер уже есть");
        long tariffId = (long) num1(c, "SELECT id FROM tariffs WHERE category_id=? ORDER BY id LIMIT 1", cid);
        if (tariffId == 0) fail("Для категории не задан тариф");
        long id = ins(c, "INSERT INTO equipment (category_id,tariff_id,serial_number,model,status,condition_note)"
                + " VALUES (?,?,?,?,'AVAILABLE',?)", cid, tariffId, serial, model, s(in.get("note")));
        Map<String, Object> out = ok();
        out.put("id", id);
        return out;
    }

    static Object equipmentStatus(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        Ses u = requireAdmin(ex);
        long id = l(in.get("id"));
        String st = s(in.get("status"));
        if (!List.of("AVAILABLE", "MAINTENANCE", "WRITTEN_OFF").contains(st)) bad("Недопустимый статус");
        Map<String, Object> e = one(c, "SELECT status FROM equipment WHERE id=? FOR UPDATE",
                r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("status", r.getString("status"));
                    return m;
                }, id);
        if (e == null) fail("Единица не найдена");
        if ("RENTED".equals(e.get("status"))) fail("Единица выдана клиенту — сначала примите возврат");
        if ("MAINTENANCE".equals(st))
            up(c, "INSERT INTO maintenance (equipment_id,created_by_user_id,defect_description,repair_cost,status)"
                    + " VALUES (?,?,'Плановое обслуживание по решению администратора',0,'OPEN')", id, u.id());
        up(c, "UPDATE equipment SET status=? WHERE id=?", st, id);
        return ok();
    }

    static Object maintenanceClose(Connection c, HttpExchange ex, Map<String, Object> in) throws SQLException {
        requireStaff(ex);
        long id = l(in.get("id"));
        Map<String, Object> m = one(c, "SELECT equipment_id,status FROM maintenance WHERE id=? FOR UPDATE",
                r -> {
                    Map<String, Object> x = new LinkedHashMap<>();
                    x.put("equipmentId", r.getLong("equipment_id")); x.put("status", r.getString("status"));
                    return x;
                }, id);
        if (m == null) fail("Заявка не найдена");
        if ("DONE".equals(m.get("status"))) fail("Заявка уже закрыта");
        up(c, "UPDATE maintenance SET status='DONE', closed_at=NOW() WHERE id=?", id);
        up(c, "UPDATE equipment SET status='AVAILABLE' WHERE id=? AND status='MAINTENANCE'", l(m.get("equipmentId")));
        return ok();
    }

    static boolean validPhoto(String v) {
        if (v.isEmpty()) return true;
        if (v.matches("^img/[A-Za-z0-9._/\\-]+$")) return true;
        try {
            URI u = URI.create(v);
            String sch = u.getScheme();
            return u.getHost() != null && ("http".equals(sch) || "https".equals(sch));
        } catch (RuntimeException e) { return false; }
    }

    static void deleteUploaded(String rel) {
        if (rel == null || !rel.startsWith("img/uploads/")) return;
        try { Files.deleteIfExists(WEB.resolve(rel)); } catch (IOException ignore) { }
    }

    static Object equipmentPhoto(Connection c, HttpExchange ex) throws Exception {
        requireAdmin(ex);
        String ct = ex.getRequestHeaders().getFirst("Content-Type");
        String boundary = null;
        if (ct != null) for (String p : ct.split(";")) {
            String t = p.trim();
            if (t.startsWith("boundary=")) {
                boundary = t.substring(9);
                if (boundary.startsWith("\"") && boundary.endsWith("\""))
                    boundary = boundary.substring(1, boundary.length() - 1);
            }
        }
        if (boundary == null) bad("Ожидается multipart/form-data");
        byte[] body = ex.getRequestBody().readAllBytes();
        List<Map<String, Object>> parts = multipart(body, boundary);
        long id = 0;
        Map<String, Object> file = null;
        for (Map<String, Object> p : parts) {
            if ("id".equals(p.get("name")) && p.get("filename") == null) id = l(new String((byte[]) p.get("data"), StandardCharsets.UTF_8));
            if ("photo".equals(p.get("name")) && p.get("filename") != null) file = p;
        }
        if (id == 0) bad("Не указана единица");
        if (file == null) bad("Файл не получен");
        byte[] data = (byte[]) file.get("data");
        if (data.length > 5 * 1024 * 1024) bad("Файл больше 5 МБ");
        String ctype = s(file.get("contentType")).toLowerCase();
        String ext = switch (ctype) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/gif" -> "gif";
            case "image/webp" -> "webp";
            default -> null;
        };
        if (ext == null) {
            if (ImageIO.read(new ByteArrayInputStream(data)) == null) bad("Это не изображение");
            ext = "img";
        }
        Path dir = WEB.resolve("img/uploads");
        Files.createDirectories(dir);
        String name = "eq-" + id + "-" + Long.toHexString(new SecureRandom().nextLong() & 0xFFFFFFL) + "." + ext;
        Files.write(dir.resolve(name), data);
        deleteUploaded(str1(c, "SELECT photo FROM equipment WHERE id=?", id));
        String rel = "img/uploads/" + name;
        up(c, "UPDATE equipment SET photo=? WHERE id=?", rel, id);
        Map<String, Object> out = ok();
        out.put("photo", rel);
        return out;
    }

    static Object equipmentPhotoUrl(Connection c, Map<String, Object> in) throws SQLException {
        long id = l(in.get("id"));
        String url = s(in.get("url")).trim();
        if (!validPhoto(url)) bad("Некорректная ссылка на изображение");
        deleteUploaded(str1(c, "SELECT photo FROM equipment WHERE id=?", id));
        up(c, "UPDATE equipment SET photo=? WHERE id=?", url.isEmpty() ? null : url, id);
        return ok();
    }

    static Object photoBulk(Connection c, Map<String, Object> in) throws SQLException {
        long cid = l(in.get("categoryId"));
        String url = s(in.get("url")).trim();
        if (cid == 0) bad("Выберите категорию");
        if (!validPhoto(url)) bad("Некорректная ссылка на изображение");
        up(c, "UPDATE categories SET photo=? WHERE id=?", url.isEmpty() ? null : url, cid);
        int updated = 0;
        if (b(in.get("applyUnits"))) {
            for (String old : list(c, "SELECT photo FROM equipment WHERE category_id=?", r -> r.getString(1), cid))
                deleteUploaded(old);
            updated = up(c, "UPDATE equipment SET photo=? WHERE category_id=?", url.isEmpty() ? null : url, cid);
        }
        Map<String, Object> out = ok();
        out.put("updated", updated);
        return out;
    }

    /* разбор multipart/form-data вручную */
    static List<Map<String, Object>> multipart(byte[] body, String boundary) {
        List<Map<String, Object>> out = new ArrayList<>();
        byte[] delim = ("--" + boundary).getBytes(StandardCharsets.ISO_8859_1);
        List<Integer> marks = new ArrayList<>();
        int from = 0;
        while (true) {
            int at = indexOf(body, delim, from);
            if (at < 0) break;
            marks.add(at);
            from = at + delim.length;
        }
        byte[] hh = "\r\n\r\n".getBytes(StandardCharsets.ISO_8859_1);
        for (int i = 0; i + 1 < marks.size(); i++) {
            int start = marks.get(i) + delim.length;
            int end = marks.get(i + 1);
            if (end - start < 4) continue;
            if (body[start] == '\r' && body[start + 1] == '\n') start += 2;
            int headEnd = indexOf(body, hh, start);
            if (headEnd < 0 || headEnd > end) continue;
            String headers = new String(body, start, headEnd - start, StandardCharsets.UTF_8);
            int ds = headEnd + 4, de = end;
            if (de >= 2 && body[de - 2] == '\r' && body[de - 1] == '\n') de -= 2;
            if (de < ds) continue;
            String name = null, filename = null, ctype = null;
            for (String line : headers.split("\r\n")) {
                String low = line.toLowerCase();
                if (low.startsWith("content-disposition")) {
                    name = attr(line, "name");
                    filename = attr(line, "filename");
                } else if (low.startsWith("content-type")) ctype = line.substring(line.indexOf(':') + 1).trim();
            }
            byte[] data = new byte[de - ds];
            System.arraycopy(body, ds, data, 0, data.length);
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("name", name); p.put("filename", filename); p.put("contentType", ctype); p.put("data", data);
            out.add(p);
        }
        return out;
    }

    static String attr(String header, String key) {
        String needle = key + "=\"";
        int i = header.indexOf(needle);
        if (i < 0) return null;
        int s2 = i + needle.length();
        int e = header.indexOf('"', s2);
        return e < 0 ? null : header.substring(s2, e);
    }

    static int indexOf(byte[] hay, byte[] needle, int from) {
        outer:
        for (int i = Math.max(0, from); i <= hay.length - needle.length; i++) {
            for (int j = 0; j < needle.length; j++) if (hay[i + j] != needle[j]) continue outer;
            return i;
        }
        return -1;
    }

    /* ================= сброс демо-данных ================= */

    static Object demoReset(Connection c, HttpExchange ex) throws SQLException {
        requireAdmin(ex);
        up(c, "SET FOREIGN_KEY_CHECKS=0");
        for (String t : new String[]{"payments", "rental_items", "maintenance", "rentals", "equipment",
                "tariffs", "categories", "clients", "users", "roles"}) up(c, "TRUNCATE TABLE " + t);
        up(c, "SET FOREIGN_KEY_CHECKS=1");
        up(c, "INSERT INTO roles(id,name) VALUES (1,'CLIENT'),(2,'OPERATOR'),(3,'ADMIN')");
        up(c, "INSERT INTO users(id,login,password_hash,full_name,role_id) VALUES"
                + " (1,'admin',SHA2('admin123',256),'Администратор проката',3),"
                + " (2,'operator1',SHA2('operator123',256),'Иванов Иван Иванович',2)");
        up(c, "INSERT INTO clients(id,user_id,phone,email,passport_number,full_name)"
                + " VALUES (1,NULL,'+7 999 000-00-01','client1@mail.ru','4010 123456','Иванов Иван Иванович')");
        up(c, "INSERT INTO categories(id,name,icon,description) VALUES"
                + " (1,'Велосипеды','🚲','Стандартные, горные, складные'),"
                + " (2,'Самокаты','🛴','Механические и электросамокаты'),"
                + " (3,'Лыжи и сноуборды','⛷️','Горные и беговые лыжи, сноуборды'),"
                + " (4,'Доп. инвентарь','🪖','Шлемы, замки, фонари')");
        up(c, "INSERT INTO tariffs(id,category_id,name,price_per_hour,price_day,price_d1,price_d2,price_d3,"
                + "price_week,price_month,deposit_amount) VALUES"
                + " (1,1,'Стандарт',400,1300,1400,1800,2500,4000,8000,10000),"
                + " (2,2,'Стандарт',300,900,1000,1400,1900,3000,6000,5000),"
                + " (3,3,'Стандарт',350,1100,1200,1600,2200,3500,7000,8000),"
                + " (4,4,'Аксессуар',150,150,150,150,150,300,700,0)");
        up(c, "INSERT INTO equipment(id,category_id,tariff_id,serial_number,model,status,condition_note) VALUES"
                + " (1,1,1,'BIKE-001','Stels Navigator 500','AVAILABLE','Стандартный'),"
                + " (2,1,1,'BIKE-002','Merida Crossway 20','AVAILABLE','Горный, 21 передача'),"
                + " (3,1,1,'BIKE-003','Forward Apache 27.5','RENTED','Горный'),"
                + " (4,1,1,'BIKE-004','Dahon Mu D8','AVAILABLE','Складной'),"
                + " (5,1,1,'BIKE-005','Electra Townie 7D','MAINTENANCE','Комфорт-класс'),"
                + " (6,2,2,'SCOOTER-001','Kugoo S3','AVAILABLE','Электросамокат'),"
                + " (7,2,2,'SCOOTER-002','Ninebot Max G30','AVAILABLE','Электросамокат'),"
                + " (8,2,2,'SCOOTER-003','Oxelo Town 7','AVAILABLE','Механический'),"
                + " (9,3,3,'SKI-001','Atomic Vantage 79','AVAILABLE','Горные лыжи'),"
                + " (10,3,3,'SKI-002','Fischer Race Jr','AVAILABLE','Беговые лыжи'),"
                + " (11,3,3,'SNB-001','Burton Ripcord 152','AVAILABLE','Сноуборд'),"
                + " (12,4,4,'ACC-001','Шлем Giro Scamp','AVAILABLE','Размер M'),"
                + " (13,4,4,'ACC-002','Велозамок Kryptonite','AVAILABLE','U-lock'),"
                + " (14,1,1,'BIKE-006','Stels Navigator 500','AVAILABLE','Стандартный'),"
                + " (15,1,1,'BIKE-007','Stels Navigator 500','MAINTENANCE','Замена цепи'),"
                + " (16,2,2,'SCOOTER-004','Kugoo S3','AVAILABLE','Электросамокат')");
        up(c, "INSERT INTO rentals(id,client_id,created_by_user_id,start_date_time,planned_end_date_time,"
                + "fact_end_date_time,status,total_cost,deposit_amount,comment) VALUES"
                + " (1,1,2,DATE_SUB(NOW(),INTERVAL 6 HOUR),DATE_SUB(NOW(),INTERVAL 2 HOUR),NULL,'ACTIVE',1600,10000,''),"
                + " (2,1,2,DATE_ADD(NOW(),INTERVAL 2 HOUR),DATE_ADD(NOW(),INTERVAL 5 HOUR),NULL,'NEW',900,5000,'Нужен шлем'),"
                + " (3,1,2,DATE_SUB(NOW(),INTERVAL 30 HOUR),DATE_SUB(NOW(),INTERVAL 27 HOUR),"
                + "  DATE_SUB(NOW(),INTERVAL 26 HOUR),'RETURNED',1400,8000,'')");
        up(c, "INSERT INTO rental_items(rental_id,equipment_id,price_per_hour) VALUES (1,3,400),(2,6,300),(3,9,350)");
        up(c, "INSERT INTO payments(rental_id,amount,payment_type,payment_method,status,created_at) VALUES"
                + " (1,1600,'RENT','CARD','COMPLETED',DATE_SUB(NOW(),INTERVAL 6 HOUR)),"
                + " (1,10000,'DEPOSIT','CASH','COMPLETED',DATE_SUB(NOW(),INTERVAL 6 HOUR)),"
                + " (3,1400,'RENT','CARD','COMPLETED',DATE_SUB(NOW(),INTERVAL 30 HOUR)),"
                + " (3,8000,'DEPOSIT','CASH','REFUNDED',DATE_SUB(NOW(),INTERVAL 30 HOUR)),"
                + " (3,350,'PENALTY','CARD','COMPLETED',DATE_SUB(NOW(),INTERVAL 26 HOUR))");
        up(c, "INSERT INTO maintenance(id,equipment_id,created_by_user_id,defect_description,repair_cost,status)"
                + " VALUES (1,5,2,'Замена тормозных колодок, протяжка спиц',800,'IN_PROGRESS'),"
                + " (2,15,2,'Замена цепи, смазка',600,'OPEN')");
        return ok();
    }

    /* ================= JSON: сериализация и разбор ================= */

    static final class Jw {
        static String write(Object o) { StringBuilder sb = new StringBuilder(); w(o, sb); return sb.toString(); }

        static void w(Object o, StringBuilder sb) {
            if (o == null) { sb.append("null"); return; }
            if (o instanceof String x) { str(x, sb); return; }
            if (o instanceof Boolean x) { sb.append(x); return; }
            if (o instanceof BigDecimal x) { sb.append(x.toPlainString()); return; }
            if (o instanceof Double x) {
                if (x.isNaN() || x.isInfinite()) sb.append("null");
                else if (x == Math.floor(x) && Math.abs(x) < 1e15) sb.append((long) (double) x);
                else sb.append(x);
                return;
            }
            if (o instanceof Number x) { sb.append(x); return; }
            if (o instanceof Map<?, ?> m) {
                sb.append('{');
                boolean first = true;
                for (Map.Entry<?, ?> e : m.entrySet()) {
                    if (!first) sb.append(',');
                    first = false;
                    str(String.valueOf(e.getKey()), sb);
                    sb.append(':');
                    w(e.getValue(), sb);
                }
                sb.append('}');
                return;
            }
            if (o instanceof Iterable<?> it) {
                sb.append('[');
                boolean first = true;
                for (Object v : it) {
                    if (!first) sb.append(',');
                    first = false;
                    w(v, sb);
                }
                sb.append(']');
                return;
            }
            str(String.valueOf(o), sb);
        }

        static void str(String s, StringBuilder sb) {
            sb.append('"');
            for (int i = 0; i < s.length(); i++) {
                char ch = s.charAt(i);
                switch (ch) {
                    case '"' -> sb.append("\\\"");
                    case '\\' -> sb.append("\\\\");
                    case '\n' -> sb.append("\\n");
                    case '\r' -> sb.append("\\r");
                    case '\t' -> sb.append("\\t");
                    case '\b' -> sb.append("\\b");
                    case '\f' -> sb.append("\\f");
                    default -> {
                        if (ch < 0x20) sb.append(String.format("\\u%04x", (int) ch));
                        else sb.append(ch);
                    }
                }
            }
            sb.append('"');
        }

        static Object parse(String s) {
            if (s == null || s.isBlank()) return new LinkedHashMap<String, Object>();
            P p = new P(s);
            p.ws();
            return p.value();
        }

        static final class P {
            final String s; int i;
            P(String s) { this.s = s; }
            void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
            char peek() { return i < s.length() ? s.charAt(i) : '\0'; }
            Object value() {
                ws();
                char ch = peek();
                if (ch == '{') return object();
                if (ch == '[') return array();
                if (ch == '"') return string();
                if (ch == 't') { i += 4; return Boolean.TRUE; }
                if (ch == 'f') { i += 5; return Boolean.FALSE; }
                if (ch == 'n') { i += 4; return null; }
                return number();
            }
            Map<String, Object> object() {
                Map<String, Object> m = new LinkedHashMap<>();
                i++; ws();
                if (peek() == '}') { i++; return m; }
                while (true) {
                    ws();
                    String k = string();
                    ws();
                    if (peek() == ':') i++;
                    m.put(k, value());
                    ws();
                    char ch = peek();
                    if (ch == ',') { i++; continue; }
                    if (ch == '}') { i++; break; }
                    break;
                }
                return m;
            }
            List<Object> array() {
                List<Object> l = new ArrayList<>();
                i++; ws();
                if (peek() == ']') { i++; return l; }
                while (true) {
                    l.add(value());
                    ws();
                    char ch = peek();
                    if (ch == ',') { i++; continue; }
                    if (ch == ']') { i++; break; }
                    break;
                }
                return l;
            }
            String string() {
                if (peek() != '"') return "";
                i++;
                StringBuilder sb = new StringBuilder();
                while (i < s.length()) {
                    char ch = s.charAt(i++);
                    if (ch == '"') break;
                    if (ch == '\\' && i < s.length()) {
                        char e = s.charAt(i++);
                        switch (e) {
                            case 'n' -> sb.append('\n');
                            case 'r' -> sb.append('\r');
                            case 't' -> sb.append('\t');
                            case 'b' -> sb.append('\b');
                            case 'f' -> sb.append('\f');
                            case 'u' -> { if (i + 4 <= s.length()) { sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; } }
                            default -> sb.append(e);
                        }
                    } else sb.append(ch);
                }
                return sb.toString();
            }
            Object number() {
                int st = i;
                if (peek() == '-' || peek() == '+') i++;
                boolean dbl = false;
                while (i < s.length()) {
                    char ch = s.charAt(i);
                    if (ch >= '0' && ch <= '9') { i++; continue; }
                    if (ch == '.' || ch == 'e' || ch == 'E' || ch == '-' || ch == '+') { dbl = true; i++; continue; }
                    break;
                }
                String t = s.substring(st, i);
                if (t.isEmpty()) return null;
                try { return dbl ? (Object) Double.valueOf(t) : (Object) Long.valueOf(t); }
                catch (NumberFormatException e) { return null; }
            }
        }
    }
}
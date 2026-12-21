import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.util.Properties;

/**
 * PHONEStore - cong cu kiem tra / chuan bi TiDB Cloud qua JDBC (TLS + xac minh chung chi).
 *
 * Doc DB_USERNAME, DB_PASSWORD tu file properties (mac dinh backend/.env.tidb, KHONG commit).
 * KHONG bao gio in mat khau.
 *
 * Chay (can JDK 17+ va file mysql-connector-j trong ~/.m2):
 *   java -cp <mysql-connector-j.jar> database/tidb/TiDbCheck.java info
 *   java -cp <...> database/tidb/TiDbCheck.java create <ten_db>        (CREATE DATABASE IF NOT EXISTS)
 *   java -cp <...> database/tidb/TiDbCheck.java enable-check           (SET GLOBAL tidb_enable_check_constraint=ON)
 *   java -cp <...> database/tidb/TiDbCheck.java counts <ten_db>        (dem ban ghi tung bang)
 *   java -cp <...> database/tidb/TiDbCheck.java schema <ten_db>        (PK, FK, UNIQUE, CHECK, index)
 *   java -cp <...> database/tidb/TiDbCheck.java drop-test <ten_db>     (CHI cho phep DB co hau to _test)
 *   Tuy chon: -Denv.file=duong/dan/file
 */
public class TiDbCheck {

    static final String HOST = System.getProperty("tidb.host", "gateway01.ap-southeast-1.prod.aws.tidbcloud.com");
    static final String PORT = System.getProperty("tidb.port", "4000");

    public static void main(String[] args) throws Exception {
        String mode = args.length > 0 ? args[0] : "info";
        String db = args.length > 1 ? args[1] : "";
        if (!db.isEmpty() && !db.matches("[a-z_]{1,40}")) throw new IllegalArgumentException("Ten database khong hop le");

        Properties env = new Properties();
        try (var r = new InputStreamReader(new FileInputStream(System.getProperty("env.file", "backend/.env.tidb")), StandardCharsets.UTF_8)) {
            env.load(r);
        }
        String user = env.getProperty("DB_USERNAME", "").trim();
        String pass = env.getProperty("DB_PASSWORD", "");
        if (user.isEmpty() || pass.isEmpty()) {
            System.out.println("Chua dien DB_USERNAME / DB_PASSWORD trong file moi truong.");
            System.exit(2);
        }

        String url = "jdbc:mysql://" + HOST + ":" + PORT + "/" + (mode.equals("create") || mode.equals("info") || mode.equals("drop-test") || mode.equals("enable-check") ? "" : db)
                + "?sslMode=VERIFY_IDENTITY&enabledTLSProtocols=TLSv1.2,TLSv1.3&connectTimeout=15000";
        try (Connection c = DriverManager.getConnection(url, user, pass); Statement st = c.createStatement()) {
            switch (mode) {
                case "info" -> info(st);
                case "create" -> {
                    st.executeUpdate("CREATE DATABASE IF NOT EXISTS `" + db + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                    System.out.println("OK: database " + db + " san sang");
                    print(st, "SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='" + db + "'");
                }
                case "enable-check" -> {
                    st.execute("SET GLOBAL tidb_enable_check_constraint = ON");
                    print(st, "SELECT @@GLOBAL.tidb_enable_check_constraint AS tidb_enable_check_constraint");
                }
                case "counts" -> counts(st, db);
                case "schema" -> schema(st, db);
                case "drop-test" -> {
                    if (!db.endsWith("_test")) throw new IllegalArgumentException("Chi duoc xoa database thu nghiem *_test");
                    st.executeUpdate("DROP DATABASE IF EXISTS `" + db + "`");
                    System.out.println("Da xoa database thu nghiem " + db);
                }
                default -> System.out.println("Che do khong hop le: " + mode);
            }
        }
    }

    static void info(Statement st) throws SQLException {
        print(st, "SELECT VERSION() AS version, CURRENT_USER() AS current_user_");
        try (ResultSet rs = st.executeQuery("SHOW STATUS LIKE 'Ssl_cipher'")) {
            while (rs.next()) System.out.println("TLS cipher: " + rs.getString(2));
        }
        print(st, "SHOW VARIABLES WHERE Variable_name IN ('tidb_enable_check_constraint','foreign_key_checks','tidb_txn_mode','transaction_isolation','time_zone','character_set_server','collation_server','sql_mode')");
        System.out.println("-- Quyen cua tai khoan:");
        print(st, "SHOW GRANTS");
        System.out.println("-- Cac database:");
        print(st, "SHOW DATABASES");
    }

    static void counts(Statement st, String db) throws SQLException {
        try (ResultSet rs = st.getConnection().createStatement().executeQuery(
                "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA='" + db + "' ORDER BY TABLE_NAME")) {
            int n = 0;
            while (rs.next()) {
                String t = rs.getString(1);
                try (ResultSet c = st.executeQuery("SELECT COUNT(*) FROM `" + db + "`.`" + t + "`")) {
                    c.next();
                    System.out.printf("%-26s %d%n", t, c.getLong(1));
                }
                n++;
            }
            System.out.println("So bang: " + n);
        }
    }

    static void schema(Statement st, String db) throws SQLException {
        String w = "TABLE_SCHEMA='" + db + "'";
        print(st, "SELECT CONSTRAINT_TYPE, COUNT(*) AS so_luong FROM information_schema.TABLE_CONSTRAINTS WHERE " + w + " GROUP BY CONSTRAINT_TYPE ORDER BY 1");
        print(st, "SELECT COUNT(*) AS check_constraints FROM information_schema.CHECK_CONSTRAINTS WHERE CONSTRAINT_SCHEMA='" + db + "'");
        print(st, "SELECT COUNT(DISTINCT TABLE_NAME, INDEX_NAME) AS so_index FROM information_schema.STATISTICS WHERE " + w);
        print(st, "SELECT TABLE_NAME, COLUMN_NAME, GENERATION_EXPRESSION FROM information_schema.COLUMNS WHERE " + w + " AND GENERATION_EXPRESSION <> ''");
        print(st, "SELECT version, description, success FROM `" + db + "`.flyway_schema_history ORDER BY installed_rank");
    }

    static void print(Statement st, String sql) throws SQLException {
        try (ResultSet rs = st.executeQuery(sql)) {
            ResultSetMetaData m = rs.getMetaData();
            while (rs.next()) {
                StringBuilder sb = new StringBuilder("  ");
                for (int i = 1; i <= m.getColumnCount(); i++) {
                    if (i > 1) sb.append(" | ");
                    sb.append(m.getColumnLabel(i)).append('=').append(rs.getString(i));
                }
                System.out.println(sb);
            }
        }
    }
}

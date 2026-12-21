package com.phonestore.util;

public final class StringUtil {

    private StringUtil() {
    }

    /** Tra ve null neu chuoi rong, nguoc lai tra ve chuoi da trim. Dung cho tham so tim kiem tuy chon. */
    public static String blankToNull(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}

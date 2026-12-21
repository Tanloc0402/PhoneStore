package com.phonestore.util;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Chuyen chuoi tieng Viet thanh slug URL: "Điện thoại cao cấp" -> "dien-thoai-cao-cap". */
public final class SlugUtil {

    private static final Pattern DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9]+");

    private SlugUtil() {
    }

    public static String toSlug(String input) {
        if (input == null) {
            return "";
        }
        String s = input.trim().replace('đ', 'd').replace('Đ', 'D');
        s = Normalizer.normalize(s, Normalizer.Form.NFD);
        s = DIACRITICS.matcher(s).replaceAll("");
        s = s.toLowerCase(Locale.ROOT);
        s = NON_ALNUM.matcher(s).replaceAll("-");
        return s.replaceAll("(^-+)|(-+$)", "");
    }
}

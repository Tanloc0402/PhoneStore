package com.phonestore.service;

import com.phonestore.dto.response.UploadResponse;
import com.phonestore.entity.StoredFile;
import com.phonestore.exception.BadRequestException;
import com.phonestore.repository.StoredFileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Luu anh san pham do admin tai len vao DATABASE (bang stored_files), ten file ngau nhien, kiem tra dinh dang.
 *
 * Khong ghi ra o dia may chu vi hosting mien phi (Render Free) khong co o dia ben vung:
 * file tren o dia se mat khi service ngu hoac redeploy. Anh duoc phuc vu boi UploadController.
 *
 * URL tra ve la duong dan tuong doi "/uploads/products/{ten}" de dung duoc ca khi chay local
 * (Frontend ghep voi dia chi Backend) lan khi chay sau proxy (Frontend va API cung ten mien).
 */
@Service
@RequiredArgsConstructor
public class FileStorageService {

    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "image/gif", ".gif");

    private final StoredFileRepository storedFileRepository;

    @Transactional
    public UploadResponse storeProductImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn file ảnh");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        String ext = ALLOWED.get(contentType);
        if (ext == null) {
            throw new BadRequestException("Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Không thể đọc file ảnh");
        }
        if (!looksLikeImage(bytes)) {
            throw new BadRequestException("Nội dung file không phải là ảnh hợp lệ");
        }
        String name = UUID.randomUUID() + ext;
        StoredFile stored = new StoredFile();
        stored.setFileName(name);
        stored.setContentType(contentType);
        stored.setSizeBytes(bytes.length);
        stored.setData(bytes);
        storedFileRepository.save(stored);
        return new UploadResponse("/uploads/products/" + name, name, bytes.length);
    }

    /** Kiem tra "magic bytes" de chan file gia mao duoi anh. */
    private static boolean looksLikeImage(byte[] b) {
        if (b.length < 12) return false;
        boolean jpg = (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8;
        boolean png = (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean gif = b[0] == 'G' && b[1] == 'I' && b[2] == 'F';
        boolean webp = b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpg || png || gif || webp;
    }
}

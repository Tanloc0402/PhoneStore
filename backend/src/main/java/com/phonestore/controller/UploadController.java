package com.phonestore.controller;

import com.phonestore.entity.StoredFile;
import com.phonestore.exception.ResourceNotFoundException;
import com.phonestore.repository.StoredFileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/**
 * Phuc vu anh san pham da upload (luu trong database) tai /uploads/products/{ten-file}.
 * Ten file la UUID ngau nhien + duoi anh, khong doan duoc va khong bao gio bi ghi de -> cho phep cache lau.
 */
@RestController
@RequiredArgsConstructor
public class UploadController {

    private final StoredFileRepository storedFileRepository;

    @GetMapping("/uploads/products/{fileName:[A-Za-z0-9-]+\\.(?:jpg|png|webp|gif)}")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> productImage(@PathVariable String fileName) {
        StoredFile file = storedFileRepository.findByFileName(fileName)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy ảnh"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .body(file.getData());
    }
}

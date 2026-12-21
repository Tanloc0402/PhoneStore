package com.phonestore.service;

import com.phonestore.dto.response.UploadResponse;
import com.phonestore.entity.StoredFile;
import com.phonestore.exception.BadRequestException;
import com.phonestore.repository.StoredFileRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FileStorageServiceTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D, 'I', 'H', 'D', 'R'};

    private final StoredFileRepository repo = mock(StoredFileRepository.class);
    private final FileStorageService service = new FileStorageService(repo);

    @Test
    void storesValidImageInDatabaseAndReturnsRelativeUrl() {
        when(repo.save(any(StoredFile.class))).thenAnswer(inv -> inv.getArgument(0));

        UploadResponse res = service.storeProductImage(new MockMultipartFile("file", "a.png", "image/png", PNG));

        ArgumentCaptor<StoredFile> saved = ArgumentCaptor.forClass(StoredFile.class);
        verify(repo).save(saved.capture());
        assertThat(saved.getValue().getData()).isEqualTo(PNG);
        assertThat(saved.getValue().getContentType()).isEqualTo("image/png");
        assertThat(res.url()).matches("/uploads/products/[0-9a-f-]{36}\\.png");
        assertThat(res.fileName()).isEqualTo(saved.getValue().getFileName());
    }

    @Test
    void rejectsFakeImageAndUnsupportedType() {
        byte[] html = "<html><script>alert(1)</script></html>".getBytes();
        assertThatThrownBy(() -> service.storeProductImage(new MockMultipartFile("file", "x.png", "image/png", html)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.storeProductImage(new MockMultipartFile("file", "x.svg", "image/svg+xml", PNG)))
                .isInstanceOf(BadRequestException.class);
        verify(repo, never()).save(any());
    }
}

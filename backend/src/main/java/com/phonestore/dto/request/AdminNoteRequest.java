package com.phonestore.dto.request;

import jakarta.validation.constraints.Size;

public record AdminNoteRequest(
        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String adminNote
) {
}

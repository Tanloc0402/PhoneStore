package com.phonestore.dto.request;

import jakarta.validation.constraints.NotNull;

/** Dung chung cho cac thao tac bat/tat (active, featured, visible). */
public record ToggleRequest(
        @NotNull(message = "Giá trị không được để trống")
        Boolean value
) {
}

package com.phonestore.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Loi nghiep vu co ma HTTP ro rang. Thong diep (message) duoc tra ve cho nguoi dung. */
@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}

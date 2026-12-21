package com.phonestore.controller.admin;

import com.phonestore.dto.response.DashboardResponse;
import com.phonestore.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
public class AdminDashboardController {

    private final DashboardService dashboardService;

    @GetMapping
    public DashboardResponse dashboard(@RequestParam(required = false) Integer year) {
        return dashboardService.getDashboard(year);
    }
}

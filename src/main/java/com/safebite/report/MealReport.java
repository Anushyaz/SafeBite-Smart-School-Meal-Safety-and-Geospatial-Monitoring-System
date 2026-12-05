package com.safebite.report;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class MealReport {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String schoolName;
    private String district;
    private String mealName;
    private String status;
    private String reportedBy;
    private String remarks;
    private String caseStatus = "REPORTED";
    private String alertStatus = "NONE";
    private Instant inspectedAt;
    private Double latitude;
    private Double longitude;
    private Instant reportedAt;

    public MealReport() {}

    public MealReport(String schoolName, String district, String mealName, String status,
                      String reportedBy, Double latitude, Double longitude) {
        this.schoolName = schoolName;
        this.district = district;
        this.mealName = mealName;
        this.status = status;
        this.reportedBy = reportedBy;
        this.latitude = latitude;
        this.longitude = longitude;
        this.reportedAt = Instant.now();
    }

    @PrePersist
    public void onCreate() {
        if (reportedAt == null) reportedAt = Instant.now();
        if (caseStatus == null) caseStatus = "REPORTED";
        if (alertStatus == null) alertStatus = "NONE";
        if ("SPOILED".equalsIgnoreCase(status) && "NONE".equals(alertStatus)) {
            alertStatus = "ACTIVE";
        }
    }

    public Long getId() { return id; }
    public String getSchoolName() { return schoolName; }
    public void setSchoolName(String schoolName) { this.schoolName = schoolName; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getMealName() { return mealName; }
    public void setMealName(String mealName) { this.mealName = mealName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReportedBy() { return reportedBy; }
    public void setReportedBy(String reportedBy) { this.reportedBy = reportedBy; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public String getCaseStatus() { return caseStatus; }
    public void setCaseStatus(String caseStatus) { this.caseStatus = caseStatus; }
    public String getAlertStatus() { return alertStatus; }
    public void setAlertStatus(String alertStatus) { this.alertStatus = alertStatus; }
    public Instant getInspectedAt() { return inspectedAt; }
    public void setInspectedAt(Instant inspectedAt) { this.inspectedAt = inspectedAt; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public Instant getReportedAt() { return reportedAt; }
}

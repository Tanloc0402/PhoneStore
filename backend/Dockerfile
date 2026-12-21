# =====================================================================
# PHONEStore Backend - Docker image (multi-stage)
#   Giai doan 1: build JAR bang Maven + JDK 17
#   Giai doan 2: chi chay JAR bang JRE 17 (image nho, khong co ma nguon / .env)
# Build:  docker build -t phonestore-backend ./backend
# Chay:   docker run -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod -e DB_URL=... -e DB_USERNAME=... \
#                    -e DB_PASSWORD=... -e JWT_SECRET=... -e CORS_ALLOWED_ORIGINS=... phonestore-backend
# =====================================================================

FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
# Tai dependency truoc (tan dung cache khi chi sua ma nguon)
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
# Unit test da chay o CI/local; o day bo qua de build nhanh tren hosting.
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd --system --uid 10001 phonestore
COPY --from=build /app/target/phonestore-backend-1.0.0.jar app.jar
USER phonestore

ENV SPRING_PROFILES_ACTIVE=prod \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1 -Djava.security.egd=file:/dev/urandom"

# Render dat bien PORT; mac dinh 8080 khi chay o noi khac.
EXPOSE 8080
# Health check do Render thuc hien qua healthCheckPath=/api/health (xem render.yaml).

ENTRYPOINT ["java", "-jar", "/app/app.jar"]

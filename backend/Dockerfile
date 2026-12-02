# build: dependencies are a separate layer, so code changes do not re-download them
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

# run: JRE only, as a non-root user
FROM eclipse-temurin:17-jre-alpine
RUN addgroup -S app && adduser -S app -G app
# avatar uploads (a volume in docker-compose.prod.yml); owned by app so the non-root process can write
RUN mkdir -p /app/uploads && chown app:app /app/uploads
WORKDIR /app
COPY --from=build /src/target/*.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

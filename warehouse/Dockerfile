FROM golang:1.24-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

# Build the Go app statically
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o warehouse .

# Run stage
FROM alpine:latest

WORKDIR /root/

# Install ca-certificates just in case
RUN apk --no-cache add ca-certificates

COPY --from=builder /app/warehouse .

EXPOSE 8001

CMD ["./warehouse"]

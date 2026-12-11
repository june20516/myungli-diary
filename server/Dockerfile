# 빌드 컨텍스트는 server/ 뿐이다(D56④).
# Go 패치 버전은 go.mod toolchain과 같아야 하고 CI가 확인합니다.
FROM golang:1.27.5@sha256:136941523eae697a27517a6ecc060bdb3638096779dc6159a0760eb4f784a0cd AS build
# GO_TAGS는 빌드 태그다. staging 배포만 staging을 넘겨 테스트 로그인을 넣는다(spec §13.2).
ARG GO_TAGS=
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -tags "${GO_TAGS}" -o /server ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot@sha256:afa5c872c891853ca7fcf1f12c3edb23f7eeef36189728842dd51042ff57f7ab
COPY --from=build /server /server
ENTRYPOINT ["/server"]
CMD ["serve"]

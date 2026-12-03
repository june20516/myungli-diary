# 데이터 접근 감사 로그(spec §4.10). 로그는 _Default 버킷(90일)에 남습니다.
#
# 남는 것:
# * secretmanager DATA_READ: Secret 값 읽기(누가, 언제)
# * iam DATA_READ: 서비스 계정 토큰 발급(impersonation, WIF 배포)
# * cloudsql DATA_WRITE: DB 사용자 만들기, 고치기, 지우기와 IAM DB 로그인
# * iap DATA_READ: 운영 API 접근
#
# cloudsql DATA_READ(쿼리 데이터 접근)는 켜지 않습니다. 양이 크고 운영 접근은 ops_audit이 남깁니다.
locals {
  audit_log_types = {
    "secretmanager.googleapis.com" = "DATA_READ"
    "iam.googleapis.com"           = "DATA_READ"
    "cloudsql.googleapis.com"      = "DATA_WRITE"
    "iap.googleapis.com"           = "DATA_READ"
  }
}

resource "google_project_iam_audit_config" "data_access" {
  for_each = local.audit_log_types

  project = var.project_id
  service = each.key

  audit_log_config {
    log_type = each.value
  }
}

# load 프로젝트의 기본 Compute 계정에서 자동으로 붙은 roles/editor를 거둡니다.
# Terraform의 Cloud Run 서비스와 Job은 모두 자기 계정을 써서 기본 Compute 계정을 쓰는 자원이 없습니다(INFRA-11).
resource "google_project_iam_member_remove" "compute_default_editor" {
  count = var.environment == "load" ? 1 : 0

  project = var.project_id
  role    = "roles/editor"
  member  = "serviceAccount:${data.google_project.this.number}-compute@developer.gserviceaccount.com"
}

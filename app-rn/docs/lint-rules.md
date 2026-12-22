# lint 규칙 대응표

Flutter 앱의 `very_good_analysis` 11.0.0이 막던 문제를 이 앱에서 무엇이 막는지 적은 표입니다(계획 3-2-1). 규칙 이름을 하나씩 옮기지 않고, 막으려던 문제로 묶었습니다. Dart에만 있는 문제(`const` 생성자, `late`, library 지시문, 위젯 생성자 등)는 뺐습니다.

기본 묶음은 `eslint-config-expo`(React, Hooks, import)와 typescript-eslint의 `strictTypeChecked`, `stylisticTypeChecked`입니다. 경고도 실패입니다(`--max-warnings 0`).

| 막으려는 문제                           | very_good_analysis                                                              | 이 앱                                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 타입을 모르는 값 쓰기                   | `avoid_dynamic_calls`, `strict_top_level_inference`                             | `no-explicit-any`, `no-unsafe-*`, tsconfig `strict`                                                            |
| 없을 수 있는 값 쓰기                    | Dart null safety                                                                | tsconfig `strictNullChecks`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `no-non-null-assertion` |
| 기다리지 않은 비동기                    | `unawaited_futures`, `discarded_futures`, `avoid_void_async`                    | `no-floating-promises`, `no-misused-promises`                                                                  |
| 쓸모없는 `await`                        | `await_only_futures`                                                            | `await-thenable`, `require-await`                                                                              |
| 갈래를 빠뜨린 분기                      | `exhaustive_cases`, `no_default_cases`                                          | `switch-exhaustiveness-check`                                                                                  |
| 오류가 아닌 값 던지기                   | `only_throw_errors`                                                             | `only-throw-error`                                                                                             |
| 삼킨 오류                               | `empty_catches`                                                                 | `no-empty-function`, `use-unknown-in-catch-callback-variable`. 빈 `catch`는 리뷰로 봄                          |
| 다른 타입끼리 비교                      | `unrelated_type_equality_checks`                                                | `eqeqeq`, `no-unnecessary-condition`, tsc                                                                      |
| 필요 없는 null 처리, 형 변환            | `unnecessary_null_checks`, `cast_nullable_to_non_nullable`                      | `no-unnecessary-condition`, `no-unnecessary-type-assertion`                                                    |
| 글자에 잘못 넣은 값                     | `no_runtimeType_toString`, `avoid_type_to_string`                               | `restrict-template-expressions`, `no-base-to-string`                                                           |
| 인자 다시 쓰기                          | `parameter_assignments`                                                         | `no-param-reassign`                                                                                            |
| 바뀌지 않는 변수                        | `prefer_final_locals`                                                           | `prefer-const`                                                                                                 |
| 남은 출력문                             | `avoid_print`                                                                   | `no-console`                                                                                                   |
| 적지 않은 의존성                        | `depend_on_referenced_packages`                                                 | `import/no-extraneous-dependencies`                                                                            |
| import 순서                             | `directives_ordering`                                                           | `import/order`                                                                                                 |
| 더 짧은 표현                            | `prefer_if_null_operators`, `prefer_null_aware_operators`, `prefer_contains`    | `prefer-nullish-coalescing`, `prefer-optional-chain`, `prefer-includes`, `object-shorthand`                    |
| 쓰지 않는 코드                          | 분석기 기본                                                                     | `no-unused-vars`                                                                                               |
| 화면이 사라진 뒤 쓰기, 잘못된 상태 갱신 | `use_build_context_synchronously`, `no_logic_in_create_state`                   | `react-hooks/*`                                                                                                |
| 포맷                                    | `lines_longer_than_80_chars`, `require_trailing_commas`, `prefer_single_quotes` | Prettier                                                                                                       |
| 기능 사이의 경계                        | `test/contract/feature_layering_test.dart`                                      | `tool/eslint/feature-boundaries.js`                                                                            |

## 옮기지 않은 것

- `public_member_api_docs`: 모든 공개 이름에 주석을 강제하지 않습니다. 이름으로 드러나지 않는 이유만 주석에 적습니다.
- `riverpod_lint`: 이 앱에는 Riverpod이 없습니다.
- `avoid_positional_boolean_parameters`: 대응하는 규칙이 typescript-eslint에 없습니다. 참, 거짓 인자는 객체로 받습니다.

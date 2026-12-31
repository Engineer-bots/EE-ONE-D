# Changelog

## [26.7.3] - 2026-12-31

### Changed
- 디시인사이드 임베드 비활성화 — 디시 측 Cloudflare 봇 검사로 갤러리 페이지 요청이 403으로 차단되어 미리보기를 만들 수 없음. 디시 링크는 일반 메시지로 그대로 남음
  - 모듈 코드와 테스트는 유지하며, `src/index.ts`의 주석을 해제하면 다시 활성화
- 디시인사이드 임베드(재활성화 시 적용): Cloudflare 검사로 차단되면 재시도 없이 봇 차단임을 안내하고, 실패 로그에 요청 URL과 `server`, `cf-mitigated` 헤더 값을 기록

## [26.7.2] - 2026-12-23

### Changed
- HTML 파싱 의존성 보안 패치 — GitHub Advisory의 high 등급 취약점 대응. 비정상적인 HTML의 해석이 일부 달라질 수 있으나 임베드 기능은 동일
  - `domutils` `3.2.2` → `4.1.2` (깊게 중첩된 문서로 인한 CPU 과다 사용·스택 초과 GHSA-42h4-gpjh-8xhf 등 6건)
  - `parse5` 제거 (서비스 거부 GHSA-wp8c-jm64-5g84)
  - 최신 `cheerio`(1.2.0)가 패치된 버전과 호환되지 않아, 디시인사이드·알리익스프레스 임베드에서 `htmlparser2`와 `css-select`를 직접 사용하도록 교체

## [26.7.1] - 2026-12-23

### Fixed
- 디시인사이드 임베드: 디시 측이 간헐적으로 요청을 차단(403)할 때 아무 응답 없이 원본 링크만 남던 문제 수정
  - 403 응답이면 3초 뒤 한 번 재시도
  - 재시도도 실패하면 원본 메시지를 유지하고 일시적 차단임을 답글로 안내 (`메시지 기록 보기` 권한 필요)
- 디시인사이드 임베드: 본문 이미지가 없는 영상 게시글의 썸네일이 임베드 안에 표시되지 않던 문제 수정

## [26.7.0] - 2026-12-15

### Added
- 알리익스프레스 상품 링크 자동 임베드 추가
  - 상품 링크가 단독으로 올라오면 상품명, 대표 이미지, 짧게 정리한 상품 페이지 링크를 담은 임베드로 바꾸고 원본 메시지를 삭제
  - 일반 상품 링크(`ko.aliexpress.com/item/...`)와 앱 공유 단축 링크(`a.aliexpress.com/_...`) 지원
  - 50자를 넘는 상품명은 제목에서 줄이고 전체 상품명을 설명에 표시
  - 상품 정보를 가져오지 못하면 원본 메시지를 유지

### Changed
- 의존성 보안 패치 반영 — GitHub Advisory의 high·moderate 등급 취약점 대응, 기존 기능 변경 없음
  - `zod` `3.25.76` → `4.6.7` (메모리 고갈 GHSA-mrhx-c7xc-m3w5)
  - `ws` `8.21.3` → `8.23.2` (메모리 고갈 DoS GHSA-37g9-w4hg-h9qr)
  - `css-what` `6.2.2` → `8.1.0` (GHSA-4x64-245j-54h4 등, cheerio 하위 의존성이라 `overrides`로 지정)

## [26.6.7] - 2026-10-23

### Changed
- 실행 런타임을 Node.js 20 → 22.23.4로 전환 (`Dockerfile` 빌드·실행 이미지 `node:22.23.4-alpine`, CI·릴리즈 워크플로우, `engines` `>=22.23.4`)
  - Node.js 2026-10 보안 릴리스(CVE-2026-111497 Brotli RCE, CVE-2026-106069 TLS 호스트명 검증 우회, CVE-2026-105482 DNS NUL 처리 등) 대응
  - Node 20은 지원 종료(EOL)되어 보안 패치가 나오지 않음. 봇 기능 및 DB 스키마 변경 없음
- `undici` 보안 패치 반영 (`6.28.0` → `6.29.1`, cheerio 의존 `7.29.0` → `7.30.1`) — GitHub Advisory의 high 등급 취약점(TLS 인증서 검증 우회 GHSA-w293-vg96-wgc3, 압축 응답 무제한 해제 DoS GHSA-3xpg-4rpp-hhhm 등) 대응. lockfile만 갱신, 기능 변경 없음

## [26.6.6] - 2026-08-31

### Fixed
- 인스타그램 임베드: 로그인·연령 확인이 필요한 제한된 게시물(oEmbed API가 `geoblock_required` 반환)을 일시적 오류로 잘못 처리하던 문제 수정
  - 재시도해도 풀리지 않는데 "잠시 후 다시 시도해주세요"라고 안내하던 문제
  - 이제 제한된 게시물임을 명확히 안내하고 원본 링크 메시지를 정리함

## [26.6.5] - 2026-08-18

### Added
- PR 및 `main` 브랜치 변경을 자동 검증하는 GitHub Actions CI 추가
  - TypeScript 빌드와 회귀 테스트, Prisma 스키마 검증, npm 보안 감사를 수행
- 기존 `prisma db push` 설치 환경을 정식 마이그레이션 이력으로 안전하게 전환하는 초기 baseline migration과 준비 스크립트 추가
- `/config clear` 명령어 추가
  - 역할 패널, 관리자 설정, 감사 로그, 공지사항, 웰컴 메시지 채널 설정을 개별 초기화 가능
- Instagram 임베드, DB 배포, 권한·서버 격리, Discord 메시지 제한, 캐시 및 이벤트 오류 처리를 검증하는 회귀 테스트 추가

### Changed
- Instagram 미리보기 조회를 변경에 취약한 내부 GraphQL API에서 공개 oEmbed 응답 기반으로 변경
  - `/p/`, `/reel/`, `/reels/` 링크를 정규화하고 로그인·레이트리밋 응답과 실제 접근 불가 게시물을 구분
- Docker 시작 절차를 `prisma db push --accept-data-loss`에서 정식 `prisma migrate deploy` 방식으로 변경
  - `npm install` 대신 lockfile 기반 `npm ci` 사용
- Discord 비동기 이벤트 핸들러에 공통 오류 경계를 적용해 처리되지 않은 Promise 거부가 프로세스에 전파되지 않도록 개선
- 봇 상태 메시지는 `DISCORD_GUILD_ID`로 지정한 운영 서버에서만 변경하도록 다중 서버 동작을 명확히 제한
- 감사 이미지 캐시는 감사 로그가 활성화된 서버에서만 동작하며, 24시간 TTL과 주기적 만료 정리를 적용
- 릴리스 워크플로우에 테스트·Prisma 검증·보안 감사를 추가하고 Docker GHA 레이어 캐시를 사용하도록 개선
- Discord.js 및 관련 의존성을 업데이트하고 최소 Node.js 버전을 `20.18.1`로 조정
- 실제 명령 옵션과 현재 기능에 맞게 README 및 명령어 문서 정비

### Fixed
- 정상 공개 Instagram 게시물을 비공개·삭제 게시물로 잘못 안내하던 문제 수정
- `/welcome edit`에서 이미 응답한 interaction에 Modal을 표시해 실패하던 문제 수정
- 다른 Discord 서버의 역할 패널 ID로 조회·수정·삭제할 수 있던 서버 소유권 검증 누락 수정
- 커스텀 명령어의 `EMBED:제목|||내용` 응답이 제목과 본문으로 묶이지 않고 별도 랜덤 응답으로 분리되던 문제 수정
- 2,000자를 초과하는 일반 커스텀 응답을 Discord 허용 길이에 맞춰 분할 전송하도록 수정
- 커스텀 명령어와 공지사항 Modal 제출 시 관리자 권한 및 관리자 채널을 다시 검증하도록 수정
- DM 등 Discord 서버 밖에서 길드 전용 명령어를 실행할 때 발생할 수 있던 null 길드 오류 수정
- 공지사항 입력이 Discord 메시지 2,000자 제한을 초과하던 문제와 도움말 Embed 필드가 1,024자 제한을 초과하던 문제 수정
- 운영 의존성의 높은 등급 보안 취약점 제거

### Removed
- 더 이상 사용하지 않는 Instagram 내부 GraphQL 설정 환경변수 제거
- 이미 제거된 공지사항 투표 기능에 대한 오래된 명령어 문서 제거

## [26.6.4] - 2026-08-18

### Fixed
- 인스타그램 API가 레이트리밋/로그인 요구로 요청을 차단할 때 "비공개 계정, 삭제된 게시물" 메시지로 잘못 안내되던 문제 수정
  - 인스타그램 GraphQL이 차단 시 반환하는 `require_login`/`status: "fail"` 응답(`data`/`errors` 필드 없음)을 기존 코드가 걸러내지 못하고 media 없음(비공개·삭제) 케이스로 오분류
  - 해당 응답을 일시적 오류로 분류하도록 수정

### Changed
- 일시적 오류(레이트리밋 등) 발생 시 3초, 6초 간격으로 최대 2회 자동 재시도하도록 변경
  - 재시도 후에도 실패하면 원본 링크 메시지를 삭제하지 않고 보존해 사용자가 다시 보낼 필요 없도록 개선 (실제 비공개·삭제 게시물은 기존과 동일하게 삭제 + 안내)

## [26.6.3] - 2026-08-18

### Fixed
- 인스타그램 공유 링크의 손상된 쿼리 파라미터(`&igsi=...`) 인식 실패 수정
  - 인스타그램 앱 공유 시 첫 파라미터가 `?`가 아닌 `&`로 시작하는 링크(`.../reel/{shortcode}/&igsi=...`)가 `IG_REGEX`에 매치되지 않아 임베드가 전혀 발송되지 않던 문제
  - `IG_REGEX`의 쿼리 구분자를 `?` → `[?&]`로 확장하고, `postUrl` 파싱도 동일하게 `?`/`&` 둘 다 clean URL 경계로 처리하도록 수정

## [26.6.2] - 2026-07-06

### Added
- 인스타그램 미리보기를 가져올 수 없을 때 사유 안내 임베드 추가
  - 기존 `⚠️` 리액션만 남기던 방식 대신, "일시적 오류" / "비공개·삭제·로그인 필요 게시물"로 사유를 구분해 안내
  - 게시물을 직접 확인할 수 있도록 원본 링크를 클릭 가능한 형태로 포함

### Changed
- 인스타그램 임베드의 `setAuthor`를 게시물 작성자 → Discord 발신자(닉네임+아바타)로 변경
  - 원본 메시지를 삭제한 뒤에도 누가 링크를 공유했는지 알 수 있도록 디시인사이드 임베드·이모지 확대 기능과 동일한 방식으로 통일
  - 인스타그램 게시물 작성자 정보는 footer(`Instagram · 작성자명`)로 이동
  - 미리보기 실패 시 안내 임베드에도 동일하게 발신자 정보 표시

## [26.6.1] - 2026-07-06

### Fixed
- 인스타그램 임베드 하이퍼링크가 게시물이 아닌 인스타그램 메인 페이지(또는 작성자 프로필)로 이동하는 문제 수정
  - `buildEmbed()`에 `setTitle()`이 없어 `setURL()`이 무시되던 것이 원인 (Discord 임베드는 title 없이 url만 설정하면 링크가 렌더링되지 않음)
  - 게시물/동영상 여부에 따라 타이틀을 구분해 표시하고, 해당 타이틀이 게시물 URL로 연결되도록 수정
- 인스타그램 GraphQL `doc_id`/`X-IG-App-ID` 값 갱신
  - 기존 값이 Instagram 측 스키마 변경으로 모든 게시물에서 `execution error`를 반환하는 상태였음을 재현으로 확인
  - 검증된 신규 `doc_id`(`10015901848480474`) + 요청 헤더(`X-FB-LSD`, `X-ASBD-ID`)로 교체

### Changed
- 임베드 생성 실패 시 원본 메시지에 `⚠️` 리액션을 남기도록 변경 (링크 미감지와 감지 후 fetch 실패를 구분 가능)
- 인스타그램 GraphQL 에러 응답과 media 없음(비공개·삭제·제한 게시물) 케이스를 구분해 로깅
- `IG_DOC_ID`, `IG_APP_ID`를 환경변수로 분리 (`.env.example`에 문서화, 기본값 유지로 기존 배포에 영향 없음)
  - Instagram이 doc_id를 다시 회전시켜도 재배포 없이 `.env` 갱신만으로 대응 가능

## [26.06.00] - 2026-06-17

### Added
- 삭제 메시지 이미지 사전 캐싱: 이미지 첨부가 포함된 메시지를 게시 시점에 메모리 캐시(바이트 상한 LRU, 총 200MB·개별 10MB)에 보관 후, 삭제 시 캐시에서 원본을 복원해 감사 로그에 첨부 (`BoundedBufferCache`)
  - 디스코드 CDN URL 만료(~24h)나 캐시에서 밀려난 오래된(partial) 메시지로 인해 드물게 삭제 이미지가 기록되지 않던 문제를 해소

### Changed
- 메시지 삭제 감사 시 이미지 복원 경로를 캐시 우선으로 변경 (캐시 미스일 때만 삭제 시점 라이브 다운로드 폴백)
- 멤버 서버 입·퇴장(`guildMemberAdd`/`guildMemberRemove`) 핸들러에 진단용 `info` 로그 추가
- 감사 로그 전송 생략(비활성·로그 채널 미설정·채널 캐시 미스) 시 사유를 `debug` 로그로 기록

### Fixed
- `guildMemberRemove`에서 partial 멤버의 `user`가 없을 때 예외로 퇴장 이력이 누락될 수 있던 문제 방어

## [26.05.03] - 2026-06-13

### Technical
- `package-lock.json`의 프로젝트 버전 메타데이터를 `package.json`과 동기화
- 선택 의존성 `fsevents`의 lockfile 메타데이터 정리

## [26.05.02] - 2026-05-28

### Technical
- Docker 이미지 버전 레이블 추가 (`org.opencontainers.image.version`)
  - Synology Container Manager 등 컨테이너 관리 도구의 자동 업데이트 감지 지원
  - 빌드 시 `VERSION` ARG로 태그 버전이 이미지 레이블에 자동 주입됨

## [26.05.01] - 2026-05-28

### Added
- 인스타그램 임베드 기능 (`igEmbed`)
  - 게시물(`/p/`), 릴스(`/reel/`, `/reels/`), IGTV(`/tv/`) URL 모두 지원
  - 단독 Instagram 링크 메시지를 Discord 임베드로 자동 교체
  - 게시물: 첫 번째 이미지 + 작성자 프로필 + 캡션
  - 릴스: 영상 썸네일(첫 프레임) + 작성자 프로필 + 캡션
  - `?utm_source`, `?igsh` 등 추적 파라미터 자동 제거
  - Instagram 내부 GraphQL API 활용 (추가 npm 의존성 없음)
  - CSRF 토큰 30분 캐싱, 미리보기 결과 5분 TTL 캐싱 적용
  - 비공개 계정·삭제 게시물은 조용히 실패 (원본 메시지 유지)

## [26.04.07] - 2026-04-20

### Fixed
- 디시인사이드 영상·GIF 게시글 임베드 이미지 개선
  - 영상 게시글: 본문에 이미지가 없을 경우 `og:image`/`twitter:image` 영상 썸네일을 폴백으로 표시
  - GIF 게시글: 본문 GIF가 8MB 초과 시 DC가 제공하는 정적 썸네일(`twitter:image`)로 폴백
  - `og:image`/`twitter:image`는 dcimg 호스트 검증을 통과한 경우에만 사용 (갤러리 대문 이미지 오삽입 방지)
  - 본문 이미지가 성공적으로 첨부된 경우 기존 동작 유지 (폴백 미사용)

## [26.04.06] - 2026-04-19

### Fixed
- 디시인사이드 마이너 갤러리 모바일 링크 임베드 오류 수정
  - 모바일 `/board/` 경로는 일반 갤러리와 마이너 갤러리 모두 사용하는 공용 형식
  - 마이너 갤러리를 일반 갤러리 URL로 변환하면 빈 응답 → 제목·갤러리가 기본값으로 표시되던 문제 해결
  - 스크래핑 결과가 기본값("디시인사이드 게시글" / "디시인사이드")일 경우 `/board/view/` ↔ `/mgallery/board/view/` 교체 후 재시도

## [26.04.05] - 2026-04-17

### Removed
- `/noti vote` 투표 기능 전체 제거
  - 동작 불안정으로 인해 `poll.ts`, 관련 모달/핸들러 코드 삭제
  - `poll_messages`, `poll_votes` DB 테이블 및 Prisma 스키마 제거

### Database
- `poll_messages`, `poll_votes` 테이블 삭제 마이그레이션 추가

## [26.04.04] - 2026-04-17

### Fixed
- 봇 컨테이너 재시작 루프 해결 (Prisma 마이그레이션 실패 상태 resolve)
  - `poll_messages`, `poll_votes` 테이블이 DB에 이미 존재한 상태에서 마이그레이션 재실행 시 `42P07: relation already exists` 에러로 실패 기록
  - `_prisma_migrations` 테이블의 `20260331000000_add_poll_tables` 레코드를 완료 상태로 업데이트하여 Prisma 차단 해제

## [26.04.03] - 2026-04-17

### Fixed
- 디시인사이드 모바일 URL 인식 불가 문제 수정
  - 모바일 URL을 데스크톱 URL로 변환 후 스크래핑하도록 변경
  - 모바일 페이지 HTML 구조가 달라 콘텐츠 추출 실패하던 문제 해결
  - `board` / `mgallery` / `mini` 타입 모두 대응
  - 임베드 링크는 사용자가 보낸 원본 모바일 URL 유지
- `/noti poll` 공지사항 채널 미설정 시 모달 전에 즉시 안내 메시지 반환
  - 기존: 모달 작성 후 제출해야 오류 확인 가능
  - 변경: 채널 미설정 시 모달 진입 전에 즉시 안내

### Technical
- `docker-compose.yml` 봇 시작 시 DB 마이그레이션 자동 적용
  - `docker compose pull && docker compose up -d`만으로 스키마 변경 자동 반영
  - `command: sh -c "npm run migrate:deploy && npm start"` 추가

## [26.04.02] - 2026-04-16

### Fixed
- 디시인사이드 임베드 이미지 표시 안정화
  - `dcimg*.dcinside.co.kr/viewimage.php` 이미지가 Referer 없이 `403`을 반환하는 케이스 대응
  - 게시글 본문 이미지와 원본 첨부파일 다운로드 링크를 모두 후보로 수집
  - 봇이 게시글 URL을 `Referer`로 포함해 이미지를 다운로드한 뒤 Discord 첨부파일(`attachment://`)로 임베드에 표시
  - `application/octet-stream`으로 내려오는 이미지도 PNG/JPG/GIF/WEBP 파일 시그니처로 판별
  - 캡차, 고정닉 아이콘, 로딩 이미지 등 게시글 본문이 아닌 시스템 이미지를 후보에서 제외
- `/noti poll` 투표 생성 안정화
  - 과거 실패한 생성 건의 `message_id = "pending"` unique 충돌로 새 투표 생성이 실패할 수 있던 문제 방지
  - 투표별 고유 pending placeholder를 사용하고, 메시지 전송/DB 업데이트 실패 시 고아 레코드와 메시지를 정리
- 커스텀 명령어와 내장 명령어 충돌 방지
  - `noti`, `welcome`, `help`, `version`, `role`을 예약어에 추가
  - 기존 DB에 충돌 커스텀 명령어가 있어도 slash command 등록이 중단되지 않도록 충돌 항목을 건너뜀

### Technical
- 패키지 버전을 `26.04.02`로 업데이트

## [26.04.01] - 2026-04-16

### Added
- 디시인사이드 임베드 모바일 URL 지원 확장
  - `https://m.dcinside.com/mgallery/{갤러리ID}/{게시글번호}` 형식 지원
  - `https://m.dcinside.com/mini/{갤러리ID}/{게시글번호}` 형식 지원
- 디시인사이드 임베드 이미지 미리보기
  - 게시글 본문에 포함된 첫 번째 이미지를 Discord Embed 이미지로 표시
  - 갤러리 대문/기본 썸네일로 오인될 수 있는 `og:image` fallback은 사용하지 않음
  - 로딩 이미지, no image, 디시 로고, 캡차 이미지는 제외

### Technical
- `.omx/` 로컬 런타임 상태 디렉터리를 Git 추적 대상에서 제외
- 디시인사이드 임베드 문서에 신규 모바일 URL 및 이미지 미리보기 동작 반영

## [1.2.1] - 2026-03-31

### Fixed
- GitHub Actions 워크플로우 GHA 캐시 제거
  - `src/` 변경 사항이 Docker 이미지에 반영되지 않던 문제 수정
  - `no-cache: true` 적용으로 매 릴리즈마다 새로 빌드

## [1.2.0] - 2026-03-31

### Added
- 공지사항 투표 기능 (`/noti poll`)
  - 투표 제목, 항목(최대 10개), 마감 시간(1~24시간), 중복 투표 허용 여부 설정
  - 버튼 클릭으로 투표, 재클릭 시 취소, 단일 투표 모드에서 다른 항목 클릭 시 자동 교체
  - 실시간 투표 수 및 비율 표시
  - 마감 시 버튼 비활성화 및 최종 결과 표시
  - 봇 재시작 시 미마감 투표 타이머 자동 복구

### Database
- `poll_messages` 테이블 추가 (투표 정보 저장)
- `poll_votes` 테이블 추가 (투표 기록 저장)

## [1.1.5] - 2026-03-14

### Removed
- 음악 재생 기능 일시 제거
  - `/play`, `/queue`, `/skip`, `/stop`, `/nowplaying` 명령어 제거
  - 음성 채널 연결 안정성 문제로 인한 일시적 제거
  - 향후 재구현 예정 (백업: `backup/music-debug-2026-03-14` 브랜치)

### Technical
- Alpine Linux 기반 Docker 이미지로 복원
- 음악 관련 패키지 제거 (play-dl, @discordjs/opus, sodium-native 등)
- 디버깅 로그 제거

## [1.0.11] - 2026-03-13

### Fixed
- 디시인사이드 모바일 URL 파싱 개선
  - 모바일 URL을 데스크톱 URL로 변환하지 않고 직접 파싱
  - 마이너 갤러리/미니 갤러리 모바일 URL 정상 처리
  - 갤러리 타입 자동 인식
  - 모든 갤러리 타입에서 미리보기 정상 작동

## [1.0.10] - 2026-03-13

### Fixed
- 디시인사이드 임베드 생성 오류 수정
  - Discord API의 빈 description 거부 문제 해결
  - summary가 있을 때만 description 설정
  - 게시글 미리보기 정상 작동
/- `/version` 명령어 개선
  - GitHub Releases 페이지로 이동하는 클릭 가능한 링크 추가
  - Description에 마크다운 링크 형식으로 제공

## [1.0.9] - 2026-03-13

### Fixed
- 디시인사이드 모바일 URL 쿼리 파라미터 지원
  - `?recommend=1`, `?page=1` 등 쿼리 파라미터 포함된 URL 정상 처리
  - 예: `https://m.dcinside.com/board/eft/2730298?recommend=1`
  - 모바일 URL 정규식 개선

## [1.0.8] - 2026-03-13

### Fixed
- `/welcome setup` 역할 5개 선택 시 오류 수정
  - Discord Modal customId 100자 제한 문제 해결
  - customId에 UUID 사용, role ID는 cache에 임시 저장
  - 모든 개수의 역할 선택 정상 작동
- `/version` 명령어 버전 정보 표시 오류 수정
  - Docker 이미지에 CHANGELOG.md 파일 포함
  - CHANGELOG.md 기반 버전 정보 정상 파싱

### Technical
- Dockerfile에 `COPY CHANGELOG.md ./` 추가
- welcome 모듈: `crypto.randomBytes`로 session ID 생성
- welcome setup/edit: cache 기반 role ID 관리

## [1.0.7] - 2026-03-13

### Added
- `/version` 명령어
  - 현재 봇 버전과 최종 업데이트 날짜 표시
  - CHANGELOG.md 기반 버전 정보 자동 파싱
  - 임베드 형식으로 깔끔한 UI

### Changed
- `/help` 명령어 권한 기반 표시 개선
  - 관리자: 기본 명령어 + 커스텀 명령어 모두 표시
  - 일반 유저: 커스텀 명령어만 표시
  - GitHub 이슈 링크는 공통 제공

## [1.0.6] - 2026-03-13

### Fixed
- `/welcome setup` 실행 시 "실행 중 오류가 발생했습니다" 문제 수정
  - Modal submit interaction timeout 문제 해결
  - 즉시 응답 예약(deferReply) 후 작업 처리
  - 5개 역할 선택 시에도 정상 동작
- `/help` 명령어 GitHub 링크 클릭 불가 문제 수정
  - Footer URL을 클릭 가능한 마크다운 링크로 변경
  - Description에 GitHub 이슈 링크 추가
- 커스텀 명령어 미리보기에 응답 내용 노출 문제 수정
  - description이 없을 때 response 내용 대신 "커스텀 명령어" 표시
  - Discord slash command 목록에서 깔끔한 표시
  - **참고**: 기존 커맨드 반영은 `/cmd reload` 실행 필요

## [1.0.5] - 2026-03-13

### Changed
- 웰컴 메시지 다중 역할 할당
  - `/welcome setup` - 최대 5개 역할 선택 가능
  - 버튼 1개 클릭으로 지정된 모든 역할 동시 부여
  - 이미 모든 역할을 보유한 경우 "이미 인증되었습니다" 표시

### Added
- `/welcome edit` 명령어
  - 기존 웰컴 메시지 수정
  - Modal에 현재 설정값 자동 입력
  - 역할 ID 쉼표로 구분하여 수정 가능

### Technical
- DB 스키마 업데이트
  - `welcome_message.role_id` → `role_ids` (String 배열)
  - **주의**: 기존 웰컴 메시지가 있는 경우, 배포 전에 데이터 백업 권장

## [1.0.4] - 2026-03-13

### Added
- 봇 상태 메시지 설정 기능
  - `/config bot_status <타입> <텍스트>` - 봇 상태 변경
  - 타입 선택: 플레이중, 시청중, 듣는중
  - DB에 저장되어 재시작 시에도 유지
  - 실시간으로 봇 프로필에 반영

- `/help` 명령어
  - 사용 가능한 모든 명령어 목록 조회
  - 기본 명령어 + 커스텀 명령어 포함
  - DM으로 전송
  - 봇 소개 및 이슈 제보 링크 포함

- 디시인사이드 모바일 URL 지원
  - `https://m.dcinside.com/board/{갤러리ID}/{게시글번호}` 형식 지원
  - 자동으로 데스크톱 URL로 변환하여 미리보기 생성

- 역할 패널 커스텀 이모지 자동 변환
  - Description에서 `:emoji_name:` 형식 자동 인식
  - 서버 커스텀 이모지로 자동 변환 (`<:emoji_name:emoji_id>`)
  - 애니메이션 이모지 지원 (`<a:emoji_name:emoji_id>`)
  - 수동으로 이모지 ID 입력할 필요 없음

### Fixed
- 웰컴 메시지 이모지 검증 로직 개선
  - 일반 텍스트 입력 시 Discord API 오류 발생 문제 수정
  - 유니코드 이모지 정규식 검증 추가
  - 유효하지 않은 입력은 무시하고 이모지 없이 버튼 생성

### Technical
- DB 스키마 업데이트
  - `guild_settings` 테이블에 `activity_type`, `activity_text` 필드 추가
  - `ActivityType` enum 추가 (PLAYING, WATCHING, LISTENING)

- 새로운 모듈 추가
  - `src/modules/help/` - 명령어 도움말

- 디시인사이드 미리보기 개선
  - 정규식 분리 (데스크톱/모바일)
  - URL 정규화 로직 강화

## [1.0.3] - 2026-03-13

### Added
- 웰컴 메시지 시스템 (`/welcome`)
  - `/config set welcome_channel` - 웰컴 채널 설정
  - `/welcome setup <역할>` - Modal로 웰컴 메시지 설정
    - 타이틀, 내용, 버튼 이모지(선택), 버튼 레이블 입력 지원
  - `/welcome remove` - 웰컴 메시지 삭제
  - 버튼 클릭 시 지정된 역할 자동 부여
  - 중복 클릭 방지 (이미 역할 보유 시 안내)
  - 길드당 1개의 웰컴 메시지 지원
  - 신규 멤버 규칙 동의 및 인증 시스템 구현

- 감사 로그 이미지 영구 보관
  - 메시지 삭제 시 이미지 자동 다운로드 및 재업로드
  - Discord CDN URL 만료 문제 해결
  - 삭제된 이미지를 로그 채널에 영구 보관
  - 여러 이미지 첨부 지원

- 음성 채널 이동 로그 (VOICE_MOVE)
  - 음성 채널 간 이동 시 별도 로그 기록
  - 이전 채널과 이후 채널 정보 표시
  - 기존 입장/퇴장 로그와 구분

### Changed
- 감사 로그 형식 대폭 개선 (DynoBot 스타일)
  - 임베드 Author에 유저 프로필 사진과 이름 표시
  - 간결한 설명으로 변경 (액션 중심)
  - Footer에 고유 ID 정보 표시
    - 음성/멤버 로그: `ID: <유저ID>`
    - 메시지 로그: `User ID: <유저ID> | Message ID: <메시지ID>`
  - 불필요한 필드 제거, 핵심 정보만 표시

- 메시지 수정 로그 개선
  - "Jump to Message" 링크 추가 (클릭 시 해당 메시지로 이동)
  - Before/After 필드로 변경 내용 명확히 표시
  - Author 정보로 누가 수정했는지 한눈에 파악

- 메시지 삭제 로그 개선
  - 메시지 내용을 Description에 직접 표시
  - Author 정보로 누가 삭제했는지 명확히 표시
  - 이미지는 임베드에 직접 첨부

- 음성 채널 로그 간소화
  - "joined voice channel #채널" 형식으로 변경
  - "left voice channel #채널" 형식으로 변경
  - "moved from #채널1 to #채널2" 형식으로 변경

- 멤버 입퇴장 로그 간소화
  - "joined the server" 형식으로 변경
  - "left the server" 형식으로 변경

- 역할 변경 로그 간소화
  - "was granted role @역할" 형식으로 변경
  - "was revoked role @역할" 형식으로 변경

### Technical
- DB 스키마 업데이트
  - `guild_settings` 테이블에 `welcome_channel_id` 필드 추가
  - `welcome_message` 테이블 신규 생성
    - id, guild_id (unique), channel_id, message_id, title, content, button_emoji, button_label, role_id
  - 1:1 관계로 길드당 1개의 웰컴 메시지 보장

- 새로운 모듈 추가
  - `src/modules/welcome/` - 웰컴 메시지 관리
  - Modal 기반 설정 인터페이스
  - 버튼 인터랙션 처리

- 감사 로그 리팩토링
  - `SendLogOptions` 인터페이스 확장 (author, title, url, footer 옵션 추가)
  - 모든 이벤트 핸들러에 일관된 형식 적용
  - 이미지 다운로드 로직 추가 (fetch API + AttachmentBuilder)

- CLAUDE.md 문서 업데이트
  - 웰컴 메시지 기능 설명 추가
  - 감사 로그 개선 사항 반영
  - 배포 및 운영 섹션 추가 (Docker 구성, 마이그레이션 가이드)

## [1.0.2] - 2026-03-12

### Added
- 커스텀 명령어 미리보기 설명 기능
  - `description` 필드 추가 (최대 100자)
  - Discord 슬래시 명령어 목록에서 명령어별 설명 표시
  - 설명이 없으면 응답 내용의 처음 100자를 자동으로 사용

- 커스텀 명령어 수정 기능
  - `/cmd edit` 명령어 추가
  - 기존 명령어의 응답 내용 및 미리보기 설명 수정 가능
  - Modal을 통한 편리한 수정 인터페이스

- Modal 기반 입력 시스템
  - `/cmd add`, `/cmd edit`를 Modal 기반으로 전환
  - 자연스러운 줄바꿈 입력 가능 (Enter 키 사용)
  - 코드블럭(\`\`\`) 및 마크다운 형식 그대로 입력 가능
  - 긴 URL 목록 입력 지원 (최대 4000자)

### Changed
- 커스텀 명령어 응답 길이 제한 확대
  - 2000자 → 4000자로 변경
  - 여러 이미지 URL 저장 가능

- 입력 처리 방식 개선
  - `\n` 이스케이프 처리 제거
  - Modal에서 입력한 줄바꿈을 실제 줄바꿈으로 자동 처리
  - 사용자가 직관적으로 입력 가능

### Technical
- DB 스키마 업데이트
  - `custom_commands` 테이블에 `description` 필드 추가 (VARCHAR(100), nullable)

- 모듈 구조 개선
  - `src/modules/customCommands/modals.ts` 추가
  - Modal 생성 및 처리 로직 분리
  - 자동완성 및 Modal submit interaction 통합 처리

## [1.0.1] - 2026-03-12

### Added
- 커스텀 명령어 고급 기능
  - 줄바꿈 지원 (`\n`을 실제 줄바꿈으로 변환)
  - 랜덤 응답 기능 (`|||` 구분자로 여러 응답 중 랜덤 선택)
  - 임베드 형식 지원 (`EMBED:제목|||내용` 형식)
  - 랜덤 + 임베드 조합 가능

### Changed
- 감사 로그 설정 통합
  - `/config set log_channel`로 로그 채널 설정 시 자동으로 감사 로그 활성화
  - 별도의 활성화 명령어 불필요
  - `/config show`에 감사 로그 상태 표시 추가

- 프로필 이미지 개선
  - DC임베드와 이모지 확대 기능에서 서버별 니트로 프로필 우선 사용
  - `member.displayAvatarURL()` 사용으로 서버별 커스텀 프로필 지원

- Docker Compose 호환성 개선
  - `version` 필드 제거 (Docker Compose v2 표준 준수)
  - 경고 메시지 제거

### Removed
- `/audit` 명령어 제거 (중복 기능)
  - `/audit on/off/channel/status` 명령어 모두 제거
  - `/config set log_channel`로 통합

### Fixed
- 감사 로그가 활성화되지 않던 문제 수정
  - `audit_enabled` 플래그 의존성 제거
  - `log_channel_id` 설정 여부만으로 감사 로그 자동 활성화

## [1.0.0] - 2026-03-12

### Added
- 관리자 설정 기능 (`/config`)
  - 역할 패널 채널, 관리자 채널, 로그 채널, 공지사항 채널 설정
  - `/config set`, `/config show` 명령어

- 역할 선택 패널 기능 (`/panel`)
  - MULTI/SINGLE 모드 지원
  - 버튼 기반 역할 토글
  - `/panel create/add/remove/list/publish/set_message` 명령어

- 커스텀 명령어 관리 (`/cmd`)
  - 관리자가 슬래시 명령어를 동적으로 생성/삭제
  - `/cmd add/remove/list/reload` 명령어
  - 예약어 검증 (panel, config, cmd, role, noti)
  - DB 저장 후 Discord API 동적 등록

- 공지사항 관리 시스템 (`/noti`)
  - Modal을 통한 공지사항 작성/발송
  - `/noti send/edit/remove` 명령어
  - 역할/채널 멘션 자동 파싱 (@역할이름 → Discord 멘션 형식)
  - 감사 로그 자동 기록

- 역할 통계 기능 (`/role`)
  - 특정 역할 보유 사용자 목록 조회 (`/role stats`)
  - 전체 역할 통계 조회 (`/role list`)

- 감사 로그 시스템
  - 음성 채널 출입/퇴장 기록
  - 메시지 수정/삭제 기록
  - 멤버 입장/퇴장 기록
  - 역할 변경 기록
  - 설정 변경 기록
  - DB + 로그 채널 동시 기록

- 자동 기능
  - 커스텀 이모지 확대 기능
  - 디시인사이드 게시글 미리보기 (Embed 형식)

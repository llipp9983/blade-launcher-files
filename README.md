# blade-launcher-files

블 레이드 런처가 읽는 배포 파일입니다. 여기를 바꾸면 런처를 다시 설치하지 않아도 유저에게 반영됩니다.

- `server.json`: 서버 이름, 주소, 버전
- `distribution.json`: 런처가 실제로 읽는 파일 (직접 고치지 말고 아래 도구로 만듭니다)
- 모드 jar와 기본 설정: Releases (`mods-v1`)

## 모드 바꾸기

1. 모드 jar 전체와 `options.txt`, `rrls.toml`을 한 폴더에 모읍니다.
2. 새 태그로 Release를 만들어 폴더 안의 파일을 모두 올립니다. (예: `mods-v2`)
3. `node tools/gen-distribution.mjs <폴더> mods-v2`를 실행합니다.
4. `distribution.json`을 커밋하고 푸시합니다. (반영까지 최대 5분)

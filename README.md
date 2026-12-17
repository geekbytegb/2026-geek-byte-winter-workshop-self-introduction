# 2026 Geek Byte Winter Workshop · Self-Introduction

[참가자 작성](https://geekbytegb.github.io/2026-geek-byte-winter-workshop-self-introduction/write.html) · [진행자 스크린](https://geekbytegb.github.io/2026-geek-byte-winter-workshop-self-introduction/) · [작성 QR 코드](docs/assets/write-qr.png)

### 현장 운영

* 멤버에게 작성 링크와 참가자 비밀번호를 전달합니다. 본인 이름을 선택해 한마디를 60자 이내로 제출합니다. 최초 제출은 공통 비밀번호와 명단으로 제한되며 개인 신원 인증은 하지 않습니다.
* 같은 브라우저에서는 이름을 다시 고르면 기존 글이 열립니다. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 제출 완료 화면의 수정 코드를 보관하세요. 공용 기기에서는 개인별 시크릿 창을 사용하고 종료하세요.
* 진행자는 입장 후 **스크린 띄우기**를 누릅니다. 대기 중에는 작성 QR 코드가 보이며 첫 제출부터 한 명씩 보여 줍니다. 발표자 목록, ←/→ 또는 Page Up/Down으로 이동합니다. 자동 전환을 켜면 10초 간격으로 반복합니다. Esc로 나갑니다.
* 화면은 5504 × 1290 비율을 유지합니다. 브라우저에서 전체 화면을 허용하지 않으면 탭 영역을 채웁니다. 이때 데스크톱에서는 F11을 사용할 수 있습니다.
* 최초 순서와 제출 시각을 유지하며 수정 시 같은 행을 갱신합니다. 화면은 이전 요청 완료 후 5초마다 갱신합니다.

### 유지보수

GitHub Pages의 배포 원본은 main 브랜치의 docs 폴더입니다. 스크립트 속성 WINTER_INPUT_PASSWORD는 이번 행사 참가자용이고 SCREEN_PASSWORD는 기존 진행자용입니다. 변경하면 해당 세션은 다음 요청부터 무효가 됩니다. 이전 행사와 같은 비밀번호를 공유하고 있는지 확인하고, 진행자 비밀번호는 멤버에게 공개하지 마세요.

apps-script/Winter.js는 기존 시트에 바인딩된 운영 프로젝트에 추가한 코드입니다. 공개본의 WINTER_NAMES는 의도적으로 비워 두었습니다. 재배포 시 비공개 프로젝트의 기존 명단을 유지하세요. 기존 Code.gs에서 요청 본문을 파싱한 직후 아래 분기를 사용합니다.

```js
if (request.app === 'winter26') return json_({ok:true, ...winter_(request)});
```

setupWinter 함수는 최초 한 번 실행합니다. 기존 비밀번호를 덮어쓰지 않습니다. 단독 실행에는 기존 운영 프로젝트의 시트 연결, 오류 처리, 서명, 잠금 함수가 필요합니다. 테스트는 저장소 루트에서 `node --test tests/winter.test.cjs`로 실행합니다.

화면에는 Geek Byte의 시즌 로고, 마스코트, 워크숍 PPT의 눈 배경 및 나눔손글씨 펜과 배민 주아체를 사용했습니다. 폰트 라이선스는 docs/assets에 동봉했습니다.

# NetWiv Notes

Run one stage at a time with the NetWiv 0.4.0 source checkout, .NET 10 SDK and the system WebView. Set NETWIV_REPO to the absolute SDK
checkout root if it is not at ../../../../NetWiv relative to this directory.

From notes/vanilla, run `dotnet run -c Release -- 7 en --demo`.
한국어 예제는 `dotnet run -c Release -- 7 ko --demo`로 실행하세요.

| Stage | English | 한국어 |
| --- | --- | --- |
| 1 | Call the greeting endpoint | C# 인사 함수 호출 |
| 2 | Save and reopen a draft | 파일에 초안 저장 |
| 3 | Theme and type size | 테마와 글자 크기 |
| 4 | Stream and cancel a sample import | 예제 메모 가져오기 및 취소 |
| 5 | Open a read-only second window | 읽기 전용 미리보기 창 |
| 6 | Hide and restore through the tray | 트레이로 숨기고 다시 열기 |
| 7 | Save and search SQLite notes | SQLite 메모 저장 및 검색 |

Remove `--demo` to persist changes. Save before closing. Stages 2–6 share
a draft file. Stage 7 uses a separate database. Both live in NetWivNotes
under local application data. Demo mode uses disposable data and a temporary
browser profile. Import appends sample text to the draft or adds individual
database rows. Cancellation keeps completed writes. The tray requires a
compatible desktop. SQLite uses the OS library. Only load trusted local assets
because the final stage explicitly allows SQL from its WebView.

`--demo`를 빼면 설정과 저장한 메모가 유지됩니다. 닫기 전에 저장하세요.
2~6단계는 초안을 공유하며 7단계는 별도 DB를 사용합니다. 가져오기를 취소해도
완료한 쓰기는 유지됩니다. 트레이와 SQLite는 시스템 지원이 필요합니다.
7단계에서는 웹 화면에서 직접 SQL을 실행하므로 신뢰하는 앱 코드만 사용하세요.

The bundled frontend modules in wwwroot/netwiv-desktop are from
@netwiv/desktop 0.4.0. See ../shared/LICENSE-APACHE and ../shared/NOTICE for SDK licensing.

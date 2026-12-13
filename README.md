# NetWiv examples

Build the same desktop notes app with plain HTML, React, Vue, Svelte, Angular or Blazor. The seven tutorial stages cover C# calls, local storage, streaming, a preview window, tray integration and SQLite search.

- [Notes](Notes/README.md) — start with plain HTML and JavaScript.
- [NotesFrontends](NotesFrontends/README.md) — compare the five framework editors using the same C# host.

## Run the demo

Install the .NET 10 SDK and the system WebView. Set `NETWIV_REPO` to the absolute path of a NetWiv 0.4.0 source checkout. The framework variants also require Node.js 24.

From this repository's root, run the final stage with disposable sample data.

```sh
dotnet run -c Release --project Notes -- 7 en --demo
```

Replace `7` with a stage number from 1 to 7. Omit `--demo` to keep your notes between runs.

## 한국어로 실행하기

.NET 10 SDK와 시스템 WebView를 준비하고 `NETWIV_REPO`에 NetWiv 0.4.0 소스 폴더의 절대 경로를 지정하세요. 저장소 루트에서 다음 명령으로 한국어 데모를 실행할 수 있습니다.

```sh
dotnet run -c Release --project Notes -- 7 ko --demo
```

처음부터 따라 하려면 7을 1로 바꾸세요. 프레임워크별 예제는 [NotesFrontends 빌드 안내](NotesFrontends/README.md)를 참고하세요.

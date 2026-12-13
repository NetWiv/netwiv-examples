# Notes frontend comparison

Keep Notes and NotesFrontends next to one another. Set NETWIV_REPO to an
absolute NetWiv 0.4.0 source checkout. Use .NET 10 SDK and Node 24 LTS.
From this folder run:

```sh
npm ci
npm run build
dotnet run -c Release --project generated/react -- 7 en --demo
```

Replace react with vue, svelte, angular or blazor. For the plain HTML edition,
run `dotnet run -c Release --project ../Notes -- 7 en --demo`.
The comparison shares the Notes shell, C# host, file and SQLite operations.
Each variant renders its own editor and toggles focus mode. The Angular
build runs ngc and the Angular linker before bundling. The Blazor editor
runs on the managed renderer. Do not publish it trimmed or with NativeAOT.

Notes와 NotesFrontends 폴더를 나란히 두고 NETWIV_REPO에 프레임워크 소스
루트의 절대 경로를 지정하세요. 한국어 예제는 en을 ko로 바꿔 실행합니다.
generated 안의 파일은 다시 생성되므로 원본 컴포넌트를 편집하세요.
일반 모드는 같은 로컬 데이터를 공유합니다. 비교 실습에는 --demo를 사용하세요.

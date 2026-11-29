# Copilot Tool Toggle

Локальное расширение для VS Code 1.148.0+: управление встроенными инструментами Copilot Agent Host из статус-бара без ручного комментирования строк в `settings.json`.

## Зачем это нужно

В **Chat: Open Customizations → Tools → Copilot** встроенные инструменты харнесса отображаются как **Always Available** и не переключаются обычными тумблерами (см. [запрос к VS Code](https://github.com/microsoft/vscode/issues/333134)). Некоторые определения инструментов занимают значительную часть контекста модели даже тогда, когда инструменты не нужны. Это расширение управляет пользовательским списком `excludedTools`; оно не гарантирует конкретной экономии токенов или доступности инструментов, которые сам VS Code исключает по умолчанию.

## Использование

1. Собрать: `npm ci && npm test && npm run package`.
2. Установить локальный `copilot-tool-toggle-0.1.0.vsix`: **Extensions: Install from VSIX…**, затем перезапустить окно VS Code.
3. Справа в статус-баре нажать **$(tools) Full**. Выбрать **Lean** (исключает `task`, `read_agent`, `write_agent`, `list_agents` и три canvas-инструмента), **Full** (очищает пользовательский список исключений), сохранённый режим либо **Customize presets…**. `ask_user` и `session_store_sql` остаются включены в Lean.
4. Customize presets открывает отдельную вкладку со слайдерами: **On = инструмент включён**. Переключения образуют черновик; **Apply** записывает их в user settings, **Reset** отменяет изменения черновика, **Save as preset…** сохраняет черновик под именем, например `withoutSubagents`, **не применяя его**. **Delete preset…** удаляет только сохранённые через UI режимы. При отключении важных инструментов перед применением будет подтверждение. Неизвестные имена из текущих исключений отображаются в **Other (not in catalog)** и могут быть включены обратно.
5. Команду `copilotToolToggle.applyPreset` с аргументом-именем можно назначить на горячую клавишу.

Команды палитры: **Copilot Tool Toggle: Pick Preset**, **Customize Tools**, **Apply Preset**, **Add Custom Tool** (ввести точное имя инструмента для отключения), **Open User Settings JSON**. Настройки `copilotToolToggle.sortBy` (`group`, `tokens`, `name`), `copilotToolToggle.showStatusBar` и `copilotToolToggle.presets` (объект вида `{ "withoutCanvas": ["open_canvas"] }`). Оценки токенов рассчитываются при открытии панели: если конкретное определение инструмента доступно в `vscode.lm.tools`, вызывается `countTokens()` первой доступной модели для текста имени, описания и JSON-схемы; иначе для `task` (19730 символов), `ask_user` (6167) и `session_store_sql` (6671) берётся грубая оценка `ceil(chars/4)`. Остальным показывается **Estimate unavailable**. Источник каждого значения выводится в панели и в Output → Copilot Tool Toggle. Ни один запрос модели для этого не отправляется; публичный API не гарантирует доступ к определениям встроенных инструментов Agent Host. Оценка — не измеренная стоимость запроса и не гарантированная экономия: сравните с Agent Debug Logs и позже добавьте ваши замеры в каталог.

## Конфигурация и ограничения

Изменяется только `chat.agentHost.copilot.modelCapabilityOverrides["*"].excludedTools` в **Global/User** settings активного профиля. Другие поля внутри `"*"` (включая `availableTools`) и настройки отдельных моделей сохраняются. Lean и пользовательские режимы сохраняют уже исключённые неизвестные каталогу имена, а Full удаляет **все** исключения. Сохранённый пользовательский режим содержит свой список неизвестных имён и дополнительно сохраняет текущие неизвестные при применении. Поэтому название режима на статус-баре сопоставляется по известной части списка; Full показывается только для пустого списка. Режимы из UI хранятся в `globalState` расширения; при совпадении имён они перекрывают режимы из `copilotToolToggle.presets`; имена Lean и Full зарезервированы.

При непустом `availableTools` показывается `$(warning)` — фактический приоритет allowlist/denylist внутри Agent Host ещё требует проверки. После изменения начинайте новую Copilot-сессию: обновление уже открытой сессии не подтверждено. Расширенный каталог в [src/catalog.ts](src/catalog.ts) содержит инструменты shell, files, search, agents, questions, skills, web, MCP, history и canvas. Часть имён и aliases (например, `bash`/`powershell`, `grep`/`rg`) — кандидаты по другому окружению и пока не подтверждены для Agent Host; aliases не отключаются автоматически. Перед отключением файловых или shell-инструментов проверяйте имя в своих Agent Debug Logs. Количество токенов из других версий Copilot CLI сознательно не перенесено как подтверждённое значение.

Расширение работает как UI extension. Согласно [документации VS Code по областям настроек](https://code.visualstudio.com/api/references/contribution-points), application-scoped settings наследуются удалённым окном из локальных user settings и не переопределяются remote settings. Реальная проверка Remote SSH/WSL пока не выполнена. Расширение не отправляет данные в сеть и не собирает телеметрию; сборка/npm требует доступа к реестру пакетов.

## Verified / Not verified

- **Verified (автоматически):** `npm test` проверяет слияние, упорядочивание, сохранение других полей/моделей, неизвестные инструменты, распознавание режимов и чтение только Global; `npm run check`, `npm run build` и `npm run package` проверяют типы, сборку и создание VSIX.
- **Verified (изолированный VS Code):** VSIX установлен в отдельный временный профиль через CLI; расширение активировалось по `onStartupFinished` без ошибок в extension-host log. Одноразовое probe-расширение в отдельном тестовом user-data-dir подтвердило запись в Global и сохранение `availableTools`/другой модели. Это проверка VS Code API, не UI самого CTT.
- **Verified пользователем (предыдущий VSIX):** QuickPick отображал Lean/Full; Lean записал семь имён, оставив `availableTools` и запись `gpt`. Новую вкладку со слайдерами, сохранение черновика и новые имена каталога пользователь ещё не проверял.
- **Not verified (Copilot):** отсутствие `task` в новой сессии, изменение уже открытой сессии, совпадение всех имён каталога с Agent Debug Logs, приоритет непустого `availableTools`.
- **Verified (settings.json в тестовом профиле):** `WorkspaceConfiguration.update` сохранил комментарий `// KEEP OUTSIDE` и другое верхнеуровневое поле, но удалил `// KEEP INSIDE` внутри перезаписанного объекта; `availableTools` и поле другой модели остались. Тест выполнен в одноразовом user-data-dir, реальные пользовательские настройки не менялись. Комментарии внутри настройки сохраняйте вне неё.
- **Not verified (Remote):** запись и чтение application-scoped настройки в окне SSH/WSL.

Документация: [VS Code API: inspect/update и QuickPick](https://code.visualstudio.com/api/references/vscode-api), [профили VS Code](https://code.visualstudio.com/docs/configure/profiles), [пример excludedTools при запуске/возобновлении Agent Host](https://github.com/microsoft/vscode/pull/340662). Последний PR описывает другую настройку и не доказывает поведение уже открытой сессии для `modelCapabilityOverrides`.

# Projekt

<p class="editor-paragraph mb-2" dir="ltr"><span style="white-space: pre-wrap;">Przygotuj aplikację wieloserwisową uruchamianą przez Docker Compose. Funkcjonalność aplikacji ma być ograniczona i pomocnicza; oceniana jest przede wszystkim architektura kontenerowa oraz możliwość szybkiego sprawdzenia działania projektu.</span></p>

## Opis Wyzwania
<p class="editor-paragraph mb-2" dir="ltr"><b><strong class="editor-text-bold font-bold" style="white-space: pre-wrap;">Projekt Docker — aplikacja wieloserwisowa w Docker Compose</strong></b></p><p class="editor-paragraph mb-2" dir="ltr"><span style="white-space: pre-wrap;">Projekt polega na przygotowaniu działającej aplikacji wieloserwisowej uruchamianej z użyciem </span><code spellcheck="false" style="white-space: pre-wrap;"><span class="editor-text-code bg-muted px-1 py-0.5 rounded font-mono text-sm">Docker</span></code><span style="white-space: pre-wrap;">, </span><code spellcheck="false" style="white-space: pre-wrap;"><span class="editor-text-code bg-muted px-1 py-0.5 rounded font-mono text-sm">Dockerfile</span></code><span style="white-space: pre-wrap;"> i </span><code spellcheck="false" style="white-space: pre-wrap;"><span class="editor-text-code bg-muted px-1 py-0.5 rounded font-mono text-sm">Docker Compose</span></code><span style="white-space: pre-wrap;">. Główny nacisk położony jest na architekturę uruchomieniową: obrazy, sieci, wolumeny, sekrety, healthchecki, reverse proxy i szybkie sprawdzenie działania.</span></p><p class="editor-paragraph mb-2" dir="ltr"><span style="white-space: pre-wrap;">Projekt powinien dać się sprawdzić w około 20 minut na osobę. Repozytorium musi zawierać </span><code spellcheck="false" style="white-space: pre-wrap;"><span class="editor-text-code bg-muted px-1 py-0.5 rounded font-mono text-sm">CHECKLIST.md</span></code><span style="white-space: pre-wrap;"> z instrukcją uruchomienia od zera, listą usług i portów, komendami testowymi, przykładowymi wynikami oraz informacją, które wymagania dodatkowe zostały wykonane.</span></p><p class="editor-paragraph mb-2"><br></p>

## Kryteria Oceny
Całkowita liczba punktów: 25

| Wymaganie | Opis | Waga |
|-----------|------|------|
| Wymaganie | Projekt zawiera docker-compose.yml uruchamiający minimum 4 usługi: frontend lub reverse proxy, backend, bazę danych oraz cache/kolejkę/workera. Sprawdzenie: docker compose config i docker compose ps. | 12% |
| Wymaganie | Główne usługi aplikacyjne są budowane z własnych Dockerfile. Minimum jeden Dockerfile używa multi-stage build, ma .dockerignore i nie uruchamia aplikacji jako root. Sprawdzenie: krótka inspekcja plików. | 16% |
| Wymaganie | Compose definiuje osobne sieci dla ruchu zewnętrznego i wewnętrznego. Ruch zewnętrzny przechodzi przez Nginx lub Traefik. Baza danych nie może mieć portu wystawionego na hosta. | 14% |
| Wymaganie | Baza danych używa named volume. Jeżeli projekt używa plików konfiguracyjnych lub trybu developerskiego, powinien używać bind mount zgodnie z przeznaczeniem. Sprawdzenie: docker volume ls oraz docker compose config. | 8% |
| Wymaganie | Projekt zawiera .env.example. Dane niepoufne są przekazywane przez zmienne środowiskowe, a hasła nie są hardkodowane w kodzie ani w Dockerfile. Preferowane użycie Docker Compose secrets. | 10% |
| Wymaganie | Backend, baza danych i cache/kolejka mają healthcheck albo równoważny mechanizm sprawdzania gotowości. Usługi zależne startują po usługach wymaganych do działania. | 8% |
| Wymaganie | README.md lub CHECKLIST.md zawiera diagram architektury, opis usług, instrukcję uruchomienia, komendy testowe i oczekiwane wyniki. Projekt musi dać się sprawdzić bez zgadywania. | 8% |
| Wymaganie | Obrazy aplikacyjne są tagowane wersją lub SHA commita. Jeżeli obrazy są publikowane do rejestru, linki/tagi muszą być podane w dokumentacji. | 4% |
| Wymaganie | W docker-compose.yml ustawiono limity CPU/pamięci dla głównych usług albo opisano ograniczenia zasobów w sposób zgodny z używaną wersją Compose. | 3% |
| Wymaganie | Dla usług aplikacyjnych skonfigurowano politykę logowania ograniczającą rozmiar logów, np. max-size i max-file. | 2% |
| Wymaganie | Backend lub worker obsługuje zamknięcie procesu, np. SIGTERM, i domyka połączenia do bazy/cache. W Compose ustawiono sensowny stop_grace_period. | 3% |
| Wymaganie | Projekt używa profiles albo osobnych plików Compose do rozdzielenia trybu podstawowego, developerskiego lub narzędzi pomocniczych. | 2% |
| Wymaganie | Aplikacja ma jeden główny zasób biznesowy, np. produkty, zadania, wpisy lub zamówienia. Musi obsługiwać co najmniej dodanie danych, odczyt listy danych oraz endpoint /health. Sprawdzenie: 2-3 komendy curl z CHECKLIST.md. | 10% |
| Wymaganie | Dane zapisane przez aplikację muszą przetrwać restart środowiska wykonany przez docker compose down && docker compose up -d, bez użycia -v. Sprawdzenie: dodać rekord, zrestartować środowisko, odczytać rekord. | 5% |
| Wymaganie | Projekt zawiera jeden dodatkowy komponent wspierający aplikację: Redis, RabbitMQ, worker albo inny proces pomocniczy. Musi być jasny dowód działania, np. log workera, nagłówek cache albo zmiana statusu zadania. | 5% |

## Zgłoszenie Rozwiązania
Proszę zaimplementować swoje rozwiązanie w tym repozytorium. Kiedy będziesz gotowy, prześlij link do tego repozytorium na platformie Cursora (cursora.org).

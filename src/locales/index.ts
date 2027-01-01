import i18n from "i18next";
import { initReactI18next } from "react-i18next";
const words = `home|Обзор|Przegląd
invoice|Фактуры|Faktury
bolt|Bolt|Bolt
stats|Аналитика|Analizy
settings|Настройки|Ustawienia
total|Все расходы|Wydatki ogółem
average|В среднем за месяц|Średnio miesięcznie
chart|Расходы по месяцам|Wydatki miesięczne
split|Структура расходов|Podział wydatków
recent|Последние операции|Ostatnie transakcje
all|Все операции|Transakcje
more|Смотреть все|Zobacz wszystkie
date|Дата|Data
provider|Поставщик|Dostawca
type|Источник|Źródło
category|Категория|Kategoria
amount|Сумма|Kwota
today|Сегодня|Dzisiaj
month|Этот месяц|Ten miesiąc
prev|Прошлый месяц|Poprzedni miesiąc
custom|Свой период|Własny okres
period|Период|Okres
demo|Демо-данные|Dane demo
updated|Обновлено|Aktualizacja
repeat|Возможные повторы|Możliwe duplikaty
refresh|Обновить|Odśwież
language|Язык|Język
hide|Скрыть суммы|Ukryj kwoty
collapse|Свернуть меню|Zwiń menu
auto|Автообновление (мин)|Odświeżanie (min)
off|Выкл.|Wył.
online|Подключено|Połączono
offline|Нет связи с сервером|Brak połączenia
empty|Нет операций за этот период|Brak transakcji w tym okresie
search|Поиск операций|Szukaj transakcji
any|Все источники|Wszystkie źródła
count|Количество|Liczba
avg|Средняя сумма|Średnia kwota
max|Максимум|Maksimum
km|км|km
distance|Расстояние|Dystans
avgKm|Средняя дистанция|Średni dystans
perKm|Цена за км|Koszt za km
vendors|По поставщикам|Według dostawcy
electricity|Электричество|Prąd
mobile|Мобильная связь|Telefon
housing|Жильё|Mieszkanie
internet|Интернет|Internet
subscriptions|Подписки|Subskrypcje
gas|Газ|Gaz
water|Вода|Woda
other|Прочее|Inne
ride|Поездка|Przejazd
high|Самый дорогой месяц|Najdroższy miesiąc
low|Самый дешёвый месяц|Najtańszy miesiąc
forecast|Прогноз на год|Prognoza roczna
compare|К прошлому месяцу|Miesiąc do miesiąca
annual|Год к году|Rok do roku
closed|Только полные завершённые месяцы|Tylko pełne zakończone miesiące
invalid|Проверьте даты|Sprawdź daty
latest|Последний год с данными|Ostatni rok z danymi
year|Текущий год|Bieżący rok
rides|Поездки|Przejazdy
detail|Операции за месяц|Transakcje miesięczne
close|Закрыть|Zamknij
sum|Всего|Razem`
  .split("\n")
  .map((l) => l.split("|"));
const dict = (i: number) => ({
  translation: Object.fromEntries(words.map((w) => [w[0], w[i]])),
});
i18n
  .use(initReactI18next)
  .init({
    lng: localStorage.lang || "ru",
    resources: { ru: dict(1), pl: dict(2) },
    interpolation: { escapeValue: false },
  });

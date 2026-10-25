/**
 * Копирование текста в буфер обмена.
 *
 * `navigator.clipboard` существует только в «защищённом контексте»: https или
 * localhost. Прод пока отдаётся по голому http, поэтому там этого API просто
 * нет, вызов падает, и кнопка «Скопировать» молча ничего не делала: локально всё
 * работало, у учеников нет.
 *
 * Запасной путь — скрытая textarea и `document.execCommand('copy')`. Он объявлен
 * устаревшим, но пока это единственный способ скопировать из http-страницы, и
 * браузеры его держат. Когда появится домен с HTTPS, ветка просто перестанет
 * использоваться.
 */

export async function copyText(text: string): Promise<boolean> {
  try {
    if (window.isSecureContext && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Доступ к буферу могут и не дать (отказ в разрешении, вкладка не в фокусе).
    // Это не повод сдаваться: ниже ещё запасной путь.
  }
  return legacyCopy(text);
}

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea');
    area.value = text;
    // Поле должно быть в документе и видимым для выделения: из `display: none`
    // выделение не берётся. Прячем за левым краем, position: fixed — чтобы
    // страница не прокрутилась к нему.
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    // iOS игнорирует select() у readonly-поля, но слушается setSelectionRange.
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

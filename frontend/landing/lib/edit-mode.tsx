'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { isAdmin, isEditor, useAuth } from '@/lib/auth';

/**
 * Режим редактора внутри курса: тумблер в шапке курса (`CourseHeader`), виден только
 * сотрудникам (админ и помощник, `isEditor`). Выключен — курс выглядит ровно как у
 * ученика, включён — на экранах появляются редакторские блоки (объявления, варианты,
 * правка задач и названий работ, разборы). Права это не меняет: тумблер решает только,
 * что рисовать, запись по-прежнему гейтит бэкенд.
 *
 * Положение помнит localStorage, по умолчанию выключен. Экраны /learn клиентские (их
 * монтирует LearnGate), поэтому значение читается ленивым инициализатором, и первый
 * кадр не мигает ученическим видом у того, кто оставил режим включённым.
 */

const EDIT_MODE_KEY = 'sfc:edit-mode';

function readEditMode(): boolean {
  try {
    return localStorage.getItem(EDIT_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

type EditModeState = { on: boolean; setOn: (on: boolean) => void };

const EditModeContext = createContext<EditModeState | null>(null);

export function EditModeProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(readEditMode);
  useEffect(() => {
    try {
      localStorage.setItem(EDIT_MODE_KEY, on ? '1' : '0');
    } catch {
      // Хранилище недоступно (приватный режим): режим просто не запомнится.
    }
  }, [on]);
  return <EditModeContext.Provider value={{ on, setOn }}>{children}</EditModeContext.Provider>;
}

export type EditMode = {
  /** Сотрудник: ему виден сам тумблер. */
  staff: boolean;
  /** Положение тумблера. */
  on: boolean;
  setOn: (on: boolean) => void;
  /** Рисовать редакторские блоки: сотрудник с включённым режимом. */
  editor: boolean;
  /** Рисовать кнопки удаления: то же, но только админ (`require_admin` в content). */
  canDelete: boolean;
};

export function useEditMode(): EditMode {
  const { user } = useAuth();
  const ctx = useContext(EditModeContext);
  // Вне курса провайдера нет: там и редакторских блоков нет, режим считается выключенным.
  const on = ctx?.on ?? false;
  const staff = isEditor(user);
  const editor = staff && on;
  return {
    staff,
    on,
    setOn: ctx?.setOn ?? (() => {}),
    editor,
    canDelete: editor && isAdmin(user),
  };
}

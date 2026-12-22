import { Alert as NativeAlert, Platform, type AlertButton } from 'react-native';

/** `Alert` do React Native não faz nada no navegador; na web usamos os diálogos do próprio navegador. */
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== 'web') return NativeAlert.alert(title, message, buttons);
    const text = [title, message].filter(Boolean).join('\n\n');
    const action = buttons?.find((b) => b.style !== 'cancel');
    if (!action) return window.alert(text);
    if (window.confirm(text)) action.onPress?.();
    else buttons?.find((b) => b.style === 'cancel')?.onPress?.();
  },
  prompt: NativeAlert.prompt,
};

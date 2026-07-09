export interface ToastDetail {
  message: string;
  kind: "xp" | "badge" | "info";
}

export function toast(message: string, kind: ToastDetail["kind"] = "info"): void {
  window.dispatchEvent(new CustomEvent<ToastDetail>("pna-toast", { detail: { message, kind } }));
}

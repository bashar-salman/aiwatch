import { Component, type ErrorInfo, type ReactNode } from "react";
import { useI18n } from "../i18n";
import { Icon } from "./Icon";

function ErrorFallback() {
  const { t } = useI18n();
  return (
    <div className="error-boundary" role="alert">
      <div className="error-boundary-card card">
        <span className="error-boundary-icon">
          <Icon name="alert" size={24} />
        </span>
        <h1>{t("common.error")}</h1>
        <p>{t("error.body")}</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          <Icon name="refresh" size={16} />
          {t("error.reload")}
        </button>
      </div>
    </div>
  );
}

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the console useful for local debugging without sending anything
    // off the device.
    console.error("AIWatch crashed:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) return <ErrorFallback />;
    return this.props.children;
  }
}

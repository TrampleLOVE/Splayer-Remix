// dbus-next 没有自带类型定义，这里只声明本项目用到的部分
declare module "dbus-next" {
  export interface BusInterface {
    export(path: string, iface: Interface): void;
    requestName(name: string, flags?: number): Promise<number>;
    disconnect(): void;
  }

  export class Interface {
    constructor(name: string);
    static configureMembers(members: {
      properties?: Record<string, { signature: string; access: number }>;
      methods?: Record<string, { inSignature: string; outSignature: string }>;
      signals?: Record<string, { signature: string }>;
    }): void;
    static emitPropertiesChanged(
      iface: Interface,
      changed: Record<string, unknown>,
      invalidated?: string[],
    ): void;
  }

  export class Variant {
    constructor(signature: string, value: unknown);
  }

  export const interface: {
    Interface: typeof Interface;
    ACCESS_READ: number;
    ACCESS_WRITE: number;
    ACCESS_READWRITE: number;
  };

  export function sessionBus(): BusInterface;
  export function systemBus(): BusInterface;

  const dbus: {
    sessionBus: typeof sessionBus;
    systemBus: typeof systemBus;
    interface: typeof interface;
    Variant: typeof Variant;
  };

  export default dbus;
}

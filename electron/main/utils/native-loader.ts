import { app } from "electron";
import { createRequire } from "module";
import path from "path";
import { processLog } from "../logger";

const requireNative = createRequire(import.meta.url);

/** 已经提示过的模块，避免每次调用都刷日志 */
const reportedMissing = new Set<string>();

/**
 * 加载一个原生插件
 * @param fileName 编译后的文件名 (例如: "external-media-integration.node")
 * @param devDirName 开发环境下的目录名 (例如: "external-media-integration")，必须位于项目根目录的 native/ 下
 */
export function loadNativeModule(fileName: string, devDirName: string) {
  let nativeModulePath: string;

  if (app.isPackaged) {
    nativeModulePath = path.join(process.resourcesPath, "native", fileName);
  } else {
    // 适配 tools 模块的路径结构 (native/tools/tools.node)
    // 其他模块可能是 (native/xxx/xxx.node) 或者 (native/xxx/index.node)
    // 这里简单约定 devDirName 就是 native 下的一级目录名
    nativeModulePath = path.join(process.cwd(), "native", devDirName, fileName);
  }

  try {
    return requireNative(nativeModulePath);
  } catch {
    // 老发行版或 compat 构建里没有原生模块属于预期情况，只提示一次
    if (!reportedMissing.has(fileName)) {
      reportedMissing.add(fileName);
      processLog.warn(`[NativeLoader] 原生模块 ${fileName} 不可用，使用回退实现`);
    }
    return null;
  }
}

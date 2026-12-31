function saveSelection(active: Element | null) {
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
        const { selectionStart, selectionEnd, selectionDirection } = active
        if (selectionStart !== null && selectionEnd !== null) {
            return () =>
                active.setSelectionRange(
                    selectionStart,
                    selectionEnd,
                    selectionDirection ?? undefined,
                )
        }
    }

    // Range 只记录起止位置。保留锚点和焦点才能恢复反向选区。
    const selection = document.getSelection()
    if (!selection) return
    const { anchorNode, anchorOffset, focusNode, focusOffset } = selection
    return () => {
        if (anchorNode?.isConnected && focusNode?.isConnected) {
            selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset)
        } else {
            selection.removeAllRanges()
        }
    }
}

/**
 * 复制文本到剪贴板。
 *
 * 安全上下文优先使用 Clipboard API。内网 HTTP 等环境尝试使用旧版复制命令。
 *
 * @returns 是否复制成功（用于调用方决定提示文案）
 */
export async function copyToClipboard(text: string, source?: HTMLElement): Promise<boolean> {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch {
        // 浏览器可能拒绝访问剪贴板或写入文本，继续尝试旧版复制命令。
    }

    if (typeof document.execCommand !== 'function') return false

    const previousFocus = document.activeElement
    const restoreSelection = saveSelection(previousFocus)
    // 弹窗会将外部焦点拉回内部。临时输入框必须留在当前弹窗的焦点范围内。
    const container =
        (source ?? previousFocus)?.closest('[role="dialog"], [role="alertdialog"]') ?? document.body
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.readOnly = true
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '0'
    textarea.style.opacity = '0'

    try {
        container.appendChild(textarea)
        textarea.focus({ preventScroll: true })
        textarea.select()
        if (
            document.activeElement !== textarea ||
            textarea.selectionStart !== 0 ||
            textarea.selectionEnd !== textarea.value.length
        ) {
            return false
        }
        return document.execCommand('copy') === true
    } catch {
        return false
    } finally {
        textarea.remove()
        try {
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
                previousFocus.focus({ preventScroll: true })
            }
            restoreSelection?.()
        } catch {
            // 复制事件可能已改变原文或控件类型。恢复选区失败不应覆盖复制结果。
        }
    }
}

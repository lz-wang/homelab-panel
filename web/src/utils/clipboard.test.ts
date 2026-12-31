import { afterEach, describe, expect, it, vi } from 'vitest'

import { copyToClipboard } from './clipboard'

function setClipboard(value: unknown) {
    Object.defineProperty(navigator, 'clipboard', { value, configurable: true })
}

function setExecCommand(value: (() => boolean) | undefined) {
    Object.defineProperty(document, 'execCommand', {
        value,
        configurable: true,
        writable: true,
    })
}

describe('copyToClipboard', () => {
    afterEach(() => {
        document.body.replaceChildren()
        setClipboard(undefined)
        setExecCommand(undefined)
        vi.restoreAllMocks()
    })

    it('uses navigator.clipboard.writeText when available', async () => {
        const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
        setClipboard({ writeText })

        const ok = await copyToClipboard('hello')

        expect(writeText).toHaveBeenCalledWith('hello')
        expect(ok).toBe(true)
    })

    it('falls back to execCommand when clipboard API is missing (HTTP insecure context)', async () => {
        // 模拟 http://192.168.x.x：非安全上下文下 navigator.clipboard 为 undefined
        setClipboard(undefined)
        const execCommand = vi.fn<() => boolean>().mockReturnValue(true)
        setExecCommand(execCommand)

        const ok = await copyToClipboard('hello')

        expect(execCommand).toHaveBeenCalledWith('copy')
        expect(ok).toBe(true)
    })

    it('falls back when navigator.clipboard.writeText rejects', async () => {
        const writeText = vi
            .fn<(text: string) => Promise<void>>()
            .mockRejectedValue(new Error('denied'))
        setClipboard({ writeText })
        const execCommand = vi.fn<() => boolean>().mockReturnValue(true)
        setExecCommand(execCommand)

        const ok = await copyToClipboard('hello')

        expect(execCommand).toHaveBeenCalledWith('copy')
        expect(ok).toBe(true)
    })

    it('falls back when writeText throws synchronously', async () => {
        setClipboard({
            writeText: () => {
                throw new Error('denied')
            },
        })
        const execCommand = vi.fn<() => boolean>().mockReturnValue(true)
        setExecCommand(execCommand)

        expect(await copyToClipboard('hello')).toBe(true)
        expect(execCommand).toHaveBeenCalledWith('copy')
    })

    it('falls back when the browser denies access to the clipboard object', async () => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            get() {
                throw new Error('denied')
            },
        })
        setExecCommand(() => true)
        expect(await copyToClipboard('hello')).toBe(true)
    })

    it.each(['input', 'textarea'] as const)(
        'restores the %s selection after a command error',
        async tag => {
            const field = document.createElement(tag)
            field.value = 'original'
            document.body.append(field)
            field.focus()
            field.setSelectionRange(1, 5, 'backward')
            setClipboard(undefined)
            setExecCommand(() => {
                field.setSelectionRange(0, 0)
                throw new Error('blocked')
            })

            expect(await copyToClipboard('hello')).toBe(false)
            expect(document.body.children).toHaveLength(1)
            expect(document.activeElement).toBe(field)
            expect([field.selectionStart, field.selectionEnd, field.selectionDirection]).toEqual([
                1,
                5,
                'backward',
            ])
        },
    )

    it.each([true, false])('restores a backward page selection when copy returns %s', async ok => {
        const start = document.createTextNode('first')
        const end = document.createTextNode('second')
        document.body.append(start, end)
        const selection = window.getSelection()!
        selection.setBaseAndExtent(end, 3, start, 1)
        setClipboard(undefined)
        setExecCommand(() => {
            selection.removeAllRanges()
            return ok
        })

        expect(await copyToClipboard('hello')).toBe(ok)
        expect(document.querySelector('textarea')).toBeNull()
        expect(selection.anchorNode).toBe(end)
        expect(selection.anchorOffset).toBe(3)
        expect(selection.focusNode).toBe(start)
        expect(selection.focusOffset).toBe(1)
    })

    it('returns false when neither API is available', async () => {
        setClipboard(undefined)
        setExecCommand(undefined)
        expect(await copyToClipboard('hello')).toBe(false)
        expect(document.querySelector('textarea')).toBeNull()
    })

    it('copies the complete text inside the source dialog and restores focus', async () => {
        const dialog = document.createElement('div')
        dialog.setAttribute('role', 'dialog')
        const button = document.createElement('button')
        dialog.append(button)
        const previousFocus = document.createElement('button')
        document.body.append(previousFocus, dialog)
        previousFocus.focus()

        const text = 'first line\nsecond line'
        const execCommand = vi.fn<() => boolean>(() => {
            const input = dialog.querySelector('textarea')
            expect(input).toBe(document.activeElement)
            expect(input?.value.slice(input.selectionStart, input.selectionEnd)).toBe(text)
            return true
        })
        setClipboard(undefined)
        setExecCommand(execCommand)

        expect(await copyToClipboard(text, button)).toBe(true)
        expect(execCommand).toHaveBeenCalledWith('copy')
        expect(document.querySelector('textarea')).toBeNull()
        expect(document.activeElement).toBe(previousFocus)
    })

    it('returns false when the temporary input cannot take focus', async () => {
        vi.spyOn(HTMLTextAreaElement.prototype, 'focus').mockImplementation(() => {})
        const execCommand = vi.fn<() => boolean>().mockReturnValue(true)
        setClipboard(undefined)
        setExecCommand(execCommand)

        expect(await copyToClipboard('hello')).toBe(false)
        expect(execCommand).not.toHaveBeenCalled()
        expect(document.querySelector('textarea')).toBeNull()
    })

    it('returns false when both methods fail', async () => {
        setClipboard(undefined)
        setExecCommand(vi.fn<() => boolean>().mockReturnValue(false))

        const ok = await copyToClipboard('hello')

        expect(ok).toBe(false)
    })
})

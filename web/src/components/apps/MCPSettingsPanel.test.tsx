import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { generateMCPToken, getMCPSettings } from '@/api/mcp'
import { copyToClipboard } from '@/utils/clipboard'

import { MCPSettingsPanel } from './MCPSettingsPanel'

vi.mock('@/api/mcp', () => ({
    getMCPSettings: vi.fn<typeof getMCPSettings>(),
    generateMCPToken: vi.fn<typeof generateMCPToken>(),
}))
vi.mock('@/utils/clipboard', () => ({ copyToClipboard: vi.fn<typeof copyToClipboard>() }))

const notify = {
    success: vi.fn<(message: string) => void>(),
    error: vi.fn<(message: string) => void>(),
}
vi.mock('@/components/common/NotifyProvider', () => ({ useNotify: () => notify }))

it('MCP 复制失败时提示手动复制，保留与复制目标一致的只读原文', async () => {
    vi.mocked(getMCPSettings).mockResolvedValue({
        code: 0,
        msg: 'OK',
        data: { enabled: true, tokens: [] },
    })
    vi.mocked(generateMCPToken).mockResolvedValue({
        code: 0,
        msg: 'OK',
        data: { token: 'sample-token', scope: 'read' },
    })
    vi.mocked(copyToClipboard).mockResolvedValue(false)
    render(<MCPSettingsPanel />)

    async function checkCopy(name: string) {
        const button = await screen.findByRole('button', { name })
        vi.clearAllMocks()
        fireEvent.click(button)
        await waitFor(() => expect(notify.error).toHaveBeenCalledWith('复制失败，请手动选择复制'))
        expect(notify.success).not.toHaveBeenCalled()
        const [text, source] = vi.mocked(copyToClipboard).mock.calls[0]
        expect(source).toBe(button)
        expect(text.length).toBeGreaterThan(0)
        expect(
            screen
                .getAllByRole('textbox')
                .some(
                    field =>
                        field.hasAttribute('readonly') &&
                        (field as HTMLInputElement).value === text,
                ),
        ).toBe(true)
    }

    await checkCopy('复制接入地址')
    await checkCopy('复制环境变量')
    await checkCopy('复制配置')
    fireEvent.click(screen.getByRole('button', { name: '生成 Token' }))
    await checkCopy('复制 token')
})

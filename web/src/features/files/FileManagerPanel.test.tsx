import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { deletes, getList, uploadFiles } from '@/api/files'

vi.mock('@/api/files', () => ({
    getList: vi.fn<typeof getList>(),
    uploadFiles: vi.fn<typeof uploadFiles>(),
    deletes: vi.fn<typeof deletes>(),
}))

const mockNotify = {
    success: vi.fn<(message: string) => void>(),
    error: vi.fn<(message: string) => void>(),
}

vi.mock('@/components/common/NotifyProvider', () => ({
    useNotify: () => mockNotify,
}))

vi.mock('@/components/common/ConfirmProvider', () => ({
    useConfirm: () => vi.fn<(options: unknown) => Promise<boolean>>(),
}))

import { FileManagerPanel } from './FileManagerPanel'

// 生成 count 个文件：编号零填充，createTime 随编号递增，列表按新→旧排序。
function makeFiles(count: number) {
    return Array.from({ length: count }, (_, index) => {
        const n = String(index + 1).padStart(2, '0')

        return {
            id: index + 1,
            src: `/uploads/a${n}.png`,
            path: `/uploads/a${n}.png`,
            fileName: `a${n}.png`,
            createTime: `2026-01-01 00:00:${n}`,
        }
    })
}

function mockList(count: number) {
    vi.mocked(getList).mockResolvedValue({
        code: 0,
        msg: 'OK',
        data: { list: makeFiles(count), count },
    })
}

describe('FileManagerPanel 分页', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('搜索关键词变化后回到第一页', async () => {
        mockList(30)
        render(<FileManagerPanel />)

        // 默认第 1 页展示最新 a30..a19。
        expect(await screen.findByText('a30.png')).toBeInTheDocument()
        expect(screen.queryByText('a19.png')).toBeInTheDocument()

        // 翻到第 3 页（a06..a01）。
        fireEvent.click(screen.getByRole('button', { name: 'Go to page 3' }))
        expect(await screen.findByText('a01.png')).toBeInTheDocument()
        expect(screen.queryByText('a30.png')).not.toBeInTheDocument()

        // 关键词变为 a：仍命中 30 条（3 页），页码必须重置回第 1 页而不是停留在第 3 页。
        fireEvent.change(screen.getByLabelText('搜索文件'), { target: { value: 'a' } })
        expect(await screen.findByText('a30.png')).toBeInTheDocument()
        expect(screen.queryByText('a01.png')).not.toBeInTheDocument()
    })

    it('刷新后总页数变少时当前页码收敛到末页', async () => {
        mockList(30)
        render(<FileManagerPanel />)

        expect(await screen.findByText('a30.png')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Go to page 3' }))
        expect(await screen.findByText('a01.png')).toBeInTheDocument()

        // 刷新后仅剩 15 个文件：3 页变 2 页，第 3 页收敛为第 2 页（a03..a01）。
        mockList(15)
        fireEvent.click(screen.getByRole('button', { name: '刷新' }))

        expect(await screen.findByText('a01.png')).toBeInTheDocument()
        expect(screen.queryByText('a15.png')).not.toBeInTheDocument()
    })

    it('关键词过滤命中不足一页时直接展示全部命中', async () => {
        mockList(30)
        render(<FileManagerPanel />)

        expect(await screen.findByText('a30.png')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Go to page 3' }))
        expect(await screen.findByText('a01.png')).toBeInTheDocument()

        // 只命中 9 条（a09..a01），不足一页。
        fireEvent.change(screen.getByLabelText('搜索文件'), { target: { value: 'a0' } })
        expect(await screen.findByText('a09.png')).toBeInTheDocument()
        expect(screen.queryByText('a10.png')).not.toBeInTheDocument()
        expect(screen.queryByText('a30.png')).not.toBeInTheDocument()
    })
})

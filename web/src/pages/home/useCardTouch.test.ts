import { renderHook } from '@testing-library/react'
import type { TouchEvent } from 'react'
import { expect, it } from 'vitest'

import { useCardTouch } from './useCardTouch'

const target = document.createElement('div')
function touch(timeStamp: number, clientX = 0) {
    return {
        currentTarget: target,
        timeStamp,
        touches: [{ clientX, clientY: 0 }],
    } as unknown as TouchEvent
}

it('只在长按松手时打开一次备用链接，拦截触摸菜单和后续点击', () => {
    const { result } = renderHook(useCardTouch)
    const card = result.current
    card.start(touch(0))
    expect(card.blockMenu()).toBe(true)
    expect(card.end(touch(500))).toBe(true)
    expect(card.end(touch(510))).toBe(false)
    expect(card.blockClick()).toBe(true)
    card.resetMouse()
    expect(card.blockMenu()).toBe(false)
    card.start(touch(600))
    expect(card.end(touch(800))).toBe(false)
    expect(card.blockClick()).toBe(false)
})

it('滑动或取消触摸后不打开链接', () => {
    const { result } = renderHook(useCardTouch)
    const card = result.current
    card.start(touch(0))
    card.move(touch(200, 20))
    expect(card.end(touch(650))).toBe(false)
    expect(card.blockClick()).toBe(true)
    card.start(touch(700))
    card.cancel()
    expect(card.end(touch(1300))).toBe(false)
})

import { useRef, type TouchEvent } from 'react'

interface Press {
    target: EventTarget
    x: number
    y: number
    start: number
}

// 在 touchend 的用户手势中打开新窗口，避免定时器触发弹窗拦截。
export function useCardTouch() {
    const press = useRef<Press | null>(null)
    const suppress = useRef(false)

    function cancel() {
        press.current = null
        suppress.current = true
    }

    function start(event: TouchEvent) {
        if (event.touches.length !== 1) return cancel()
        const touch = event.touches[0]
        suppress.current = false
        press.current = {
            target: event.currentTarget,
            x: touch.clientX,
            y: touch.clientY,
            start: event.timeStamp,
        }
    }

    function move(event: TouchEvent) {
        const active = press.current
        const touch = event.touches[0]
        if (
            active &&
            (event.touches.length !== 1 ||
                Math.hypot(touch.clientX - active.x, touch.clientY - active.y) > 10)
        )
            cancel()
    }

    function end(event: TouchEvent) {
        const active = press.current
        press.current = null
        if (
            !active ||
            active.target !== event.currentTarget ||
            event.timeStamp - active.start < 500
        )
            return false
        suppress.current = true
        return true
    }

    return {
        start,
        move,
        end,
        cancel,
        resetMouse: () => {
            suppress.current = false
        },
        blockClick: () => suppress.current,
        blockMenu: () => !!press.current || suppress.current,
    }
}

import React from 'react'
import { WelcomePage } from './WelcomePage'

export type WelcomeTabProps = React.ComponentProps<typeof WelcomePage> & {
  editorBg?: string
}

export const WelcomeTab: React.FC<WelcomeTabProps> = ({ editorBg = '#1f1f1f', ...props }) => {
  return (
    <div
      className="h-full w-full overflow-hidden text-[#cccccc] text-[13px]"
      style={{ backgroundColor: editorBg }}
    >
      <WelcomePage {...props} />
    </div>
  )
}

export default function TemplatePreview({ form }) {
    return (
        <div className="bg-gray-50 rounded-2xl p-5 max-w-sm mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Header */}
                {form.header_format !== 'NONE' && form.header && (
                    <div className="px-4 pt-4 pb-2 border-b border-gray-100">
                        {form.header_format === 'TEXT' && (
                            <p className="text-sm font-medium text-gray-900">{form.header}</p>
                        )}
                        {['IMAGE', 'VIDEO'].includes(form.header_format) && (
                            <div className="bg-gray-200 rounded-xl h-32 flex items-center justify-center text-gray-400 text-sm">
                                {form.header_format === 'IMAGE' ? '📷 Image' : '🎬 Video'}
                            </div>
                        )}
                        {form.header_format === 'DOCUMENT' && (
                            <div className="bg-gray-200 rounded-xl h-20 flex items-center justify-center text-gray-400 text-sm">
                                📄 Document
                            </div>
                        )}
                    </div>
                )}

                {/* Body */}
                <div className="px-4 py-3">
                    <p className="text-sm text-gray-800 whitespace-pre-wrap">
                        {form.body || 'Your message body will appear here...'}
                    </p>
                </div>

                {/* Footer */}
                {form.footer && (
                    <div className="px-4 pb-2">
                        <p className="text-xs text-gray-400">{form.footer}</p>
                    </div>
                )}

                {/* Buttons */}
                {form.buttons.length > 0 && (
                    <div className="px-4 pb-4 space-y-2">
                        <div className="border-t border-gray-100 pt-2" />
                        {form.buttons.map((btn, i) => (
                            <div key={i} className="w-full py-2.5 px-4 border border-gray-200 rounded-full text-center text-sm font-medium text-green-600 bg-white">
                                {btn.text || `Button ${i + 1}`}
                                <span className="text-[10px] text-gray-400 ml-1">
                                    ({btn.type === 'QUICK_REPLY' ? 'Reply' : btn.type === 'URL' ? 'URL' : 'Call'})
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <div className="mt-2 text-center">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">{form.category} &middot; {form.language}</span>
            </div>
        </div>
    );
}

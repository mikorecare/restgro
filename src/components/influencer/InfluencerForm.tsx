import Script from "next/script";

const formId = "NpIxBoTvQVejg4ZBXxnB";
const url = `https://api.leadconnectorhq.com/widget/form/${formId}`;

export function InfluencerForm() {
  return (
    <div className="rg-influencer-form">
      <iframe
        src={url}
        id={`inline-${formId}`}
        title="Apply Influencer Form"
        data-layout="{'id':'INLINE'}"
        data-trigger-type="alwaysShow"
        data-trigger-value=""
        data-activation-type="alwaysActivated"
        data-activation-value=""
        data-deactivation-type="neverDeactivate"
        data-deactivation-value=""
        data-form-name="Apply Influencer Form"
        data-height="532"
        data-layout-iframe-id={`inline-${formId}`}
        data-form-id={formId}
      />
      <Script src="https://link.msgsndr.com/js/form_embed.js" strategy="afterInteractive" />
      <a className="rg-influencer-fallback" href={url} target="_blank" rel="noopener noreferrer">Having trouble? Open the application form directly.</a>
    </div>
  );
}

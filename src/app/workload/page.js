import PageHeader from "../../components/common/PageHeader.js";
import WorkloadForm from "../../components/workload/WorkloadForm.js";

export default function WorkloadPage() {
  return (
    <>
      <PageHeader title="New Workload" description="Describe your application. CloudWise will recommend a cloud model, compare costs and simulate scaling." />
      <WorkloadForm />
    </>
  );
}

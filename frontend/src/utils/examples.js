export const examples = [
  {
    title: 'Binary search · Java',
    input: '{"nums":[2,4,7,11,16,23,31],"target":16}',
    code: `public int search(int[] nums, int target) {
  int left = 0, right = nums.length - 1;
  while (left <= right) {
    int mid = left + (right - left) / 2;
    if (nums[mid] == target) return mid;
    if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}`
  },
  {
    title: 'Reverse an array · JavaScript',
    input: '{"nums":[3,8,5,1,9]}',
    code: `function reverse(nums) {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const temp = nums[left];
    nums[left] = nums[right];
    nums[right] = temp;
    left++;
    right--;
  }
  return nums;
}`
  },
  {
    title: 'Maximum subarray · Java',
    input: '{"nums":[-2,1,-3,4,-1,2,1,-5,4]}',
    code: `public int maxSubArray(int[] nums) {
  int best = nums[0], sum = nums[0];
  for (int i = 1; i < nums.length; i++) {
    sum = Math.max(nums[i], sum + nums[i]);
    best = Math.max(best, sum);
  }
  return best;
}`
  },
  {
    title: 'Running total · JavaScript',
    input: '{"values":[4,2,7,3]}',
    code: `function total(values) {
  let sum = 0;
  for (const x of values) {
    sum += x;
    console.log(sum);
  }
  return sum;
}`
  }
]

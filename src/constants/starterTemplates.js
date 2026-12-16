import {
  LANGUAGE_ID_FOR_CPP,
  LANGUAGE_ID_FOR_JAVA,
  LANGUAGE_ID_FOR_JAVASCRIPT,
  LANGUAGE_ID_FOR_PYTHON3,
} from "./constants";

export const STARTER_TEMPLATES = [
  {
    id: "javascript-count",
    title: "Count with a loop",
    language: LANGUAGE_ID_FOR_JAVASCRIPT,
    code: `for (let count = 1; count <= 5; count++) {
  console.log(count);
}
`,
  },
  {
    id: "javascript-double",
    title: "Double a number with a function",
    language: LANGUAGE_ID_FOR_JAVASCRIPT,
    code: `function double(number) {
  return number * 2;
}

console.log(double(7));
`,
  },
  {
    id: "javascript-sort",
    title: "Sort a list of scores",
    language: LANGUAGE_ID_FOR_JAVASCRIPT,
    code: `const scores = [42, 7, 19];
scores.sort((first, second) => first - second);
console.log(scores.join(" "));
`,
  },
  {
    id: "python-count",
    title: "Count with a loop",
    language: LANGUAGE_ID_FOR_PYTHON3,
    code: `for count in range(1, 6):
    print(count)
`,
  },
  {
    id: "python-double",
    title: "Double a number with a function",
    language: LANGUAGE_ID_FOR_PYTHON3,
    code: `def double(number):
    return number * 2


print(double(7))
`,
  },
  {
    id: "python-sort",
    title: "Sort a list of scores",
    language: LANGUAGE_ID_FOR_PYTHON3,
    code: `scores = [42, 7, 19]
scores.sort()
print(*scores)
`,
  },
  {
    id: "cpp-count",
    title: "Count with a loop",
    language: LANGUAGE_ID_FOR_CPP,
    code: `#include <iostream>

int main() {
  for (int count = 1; count <= 5; ++count) {
    std::cout << count << '\\n';
  }
}
`,
  },
  {
    id: "cpp-double",
    title: "Double a number with a function",
    language: LANGUAGE_ID_FOR_CPP,
    code: `#include <iostream>

int doubleNumber(int number) {
  return number * 2;
}

int main() {
  std::cout << doubleNumber(7) << '\\n';
}
`,
  },
  {
    id: "cpp-sort",
    title: "Sort a list of scores",
    language: LANGUAGE_ID_FOR_CPP,
    code: `#include <algorithm>
#include <array>
#include <iostream>

int main() {
  std::array<int, 3> scores = {42, 7, 19};
  std::sort(scores.begin(), scores.end());
  for (int score : scores) {
    std::cout << score << ' ';
  }
  std::cout << '\\n';
}
`,
  },
  {
    id: "java-count",
    title: "Count with a loop",
    language: LANGUAGE_ID_FOR_JAVA,
    code: `public class Main {
  public static void main(String[] args) {
    for (int count = 1; count <= 5; count++) {
      System.out.println(count);
    }
  }
}
`,
  },
  {
    id: "java-double",
    title: "Double a number with a function",
    language: LANGUAGE_ID_FOR_JAVA,
    code: `public class Main {
  static int doubleNumber(int number) {
    return number * 2;
  }

  public static void main(String[] args) {
    System.out.println(doubleNumber(7));
  }
}
`,
  },
  {
    id: "java-sort",
    title: "Sort a list of scores",
    language: LANGUAGE_ID_FOR_JAVA,
    code: `import java.util.Arrays;

public class Main {
  public static void main(String[] args) {
    int[] scores = {42, 7, 19};
    Arrays.sort(scores);
    for (int score : scores) {
      System.out.print(score + " ");
    }
    System.out.println();
  }
}
`,
  },
];
